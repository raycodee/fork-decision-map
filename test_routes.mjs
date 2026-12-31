import assert from "node:assert/strict";
import { route } from "./worker.mjs";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("drizzle/0000_accounts.sql", "utf8"));
const db = {
  prepare(query) {
    const stmt = sql.prepare(query);
    return {
      bind(id) {
        return { first: () => stmt.get(id), run: () => stmt.run(id) };
      },
    };
  },
};
const assets = {
  "/account.html": readFileSync("web/account.html", "utf8"),
  "/index.html": "demo",
  "/workspace.html": '<html data-account="local">',
  "/app.js": "private",
};
const visit = (path, headers) =>
  route(new Request("https://fork.example" + path, { headers }), assets, db);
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
const identity = {
  "oai-authenticated-user-id": "u1",
  "oai-authenticated-user-email": "test@example.org",
};
assert.match(
  await (await visit("/account.html")).text(),
  /signin-with-chatgpt/,
);
assert.match(
  await (await visit("/workspace.html", identity)).text(),
  /form method="post"/,
);
const signup = (origin) =>
  route(
    new Request("https://fork.example/account.html", {
      method: "POST",
      headers: {
        ...identity,
        Origin: origin,
        "Content-Type": "application/x-www-form-urlencoded",
      },
    }),
    assets,
    db,
  );
assert.equal((await signup("https://other.example")).status, 403);
assert.equal((await signup("https://fork.example")).status, 303);
assert.equal((await signup("https://fork.example")).status, 303);
assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM fork_accounts").get().n, 1);
assert.match(
  await (
    await visit("/workspace.html", {
      ...identity,
      "oai-authenticated-user-id": "u2",
    })
  ).text(),
  /Create account/,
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
