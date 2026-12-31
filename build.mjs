import { analyze } from "./analysis.mjs";
import {
  cpSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  copyFileSync,
} from "node:fs";
import { route } from "./worker.mjs";
const assets = {};
for (const file of readdirSync("web", { recursive: true })) {
  if (/^[\w./-]+\.(m?js|html|txt)$/.test(file))
    assets["/" + file] = readFileSync("web/" + file, "utf8");
}
mkdirSync("dist/server", { recursive: true });
writeFileSync(
  "dist/server/index.js",
  "const assets=" +
    JSON.stringify(assets) +
    ";\n" +
    analyze.toString() +
    "\n" +
    route.toString() +
    "\nexport default {fetch(request,env){return route(request,assets,env.DB,env.OPENAI_API_KEY)}};",
);
mkdirSync("dist/.openai", { recursive: true });
copyFileSync(".openai/hosting.json", "dist/.openai/hosting.json");

cpSync("drizzle", "dist/drizzle", { recursive: true });
