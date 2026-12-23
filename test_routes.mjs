import assert from "node:assert/strict";
import { route } from "./worker.mjs";
const assets = {
  "/index.html": "demo",
  "/workspace.html": '<html data-account="local">',
  "/app.js": "private",
};
const visit = (path, headers) =>
  route(new Request("https://fork.example" + path, { headers }), assets);
assert.equal(await (await visit("/")).text(), "demo");
assert.equal((await visit("/app.js")).status, 401);
assert.equal(
  (await visit("/workspace.html?start")).headers.get("Location"),
  "/signin-with-chatgpt?return_to=%2Fworkspace.html%3Fstart",
);
assert.equal(
  (await visit("/workspace.html?return_to=https://example.org")).headers.get(
    "Location",
  ),
  "/signin-with-chatgpt?return_to=%2Fworkspace.html",
);
assert.equal(
  await (
    await visit("/workspace.html", {
      "oai-authenticated-user-id": "u1",
      "oai-authenticated-user-email": "test@example.org",
    })
  ).text(),
  '<html data-account="u1">',
);
console.log("Public demo, sign-in boundary and visitor isolation passed");
assert.equal(
  (await visit("/workspace.html?reset")).headers.get("Location"),
  "/signin-with-chatgpt?return_to=%2Fworkspace.html%3Freset",
);
assert.equal(
  (
    await visit("/workspace.html?reset&return_to=https://example.org")
  ).headers.get("Location"),
  "/signin-with-chatgpt?return_to=%2Fworkspace.html%3Freset",
);
