import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { route } from "./worker.mjs";
const sql = new DatabaseSync(":memory:");
for (const file of ["0000_accounts", "0001_analysis"])
  sql.exec(readFileSync("drizzle/" + file + ".sql", "utf8"));
sql.exec("INSERT INTO fork_accounts(user_id) VALUES ('u')");
const db = {
  prepare: (q) => ({
    bind: (...args) => ({ first: () => sql.prepare(q).get(...args) }),
  }),
};
const texts = [
  "Job A in Boston, pays $45 per hour.",
  "Job B in London with training and mentoring.",
];
const send = (
  user = "u",
  key = "test",
  origin = "https://fork.example",
  body = { texts, goal: "growth" },
) =>
  route(
    new Request("https://fork.example/api/analyze", {
      method: "POST",
      headers: {
        "oai-authenticated-user-id": user,
        "oai-authenticated-user-email": "a@example.com",
        origin,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    }),
    {},
    db,
    key,
  );
assert.equal((await send("")).status, 401);
assert.equal((await send("u", "")).status, 503);
assert.equal(
  (await send("u", "test", "https://elsewhere.example")).status,
  403,
);
assert.equal((await send("unknown")).status, 403);
assert.equal((await send("u", "test", undefined, { texts: [] })).status, 400);
let calls = 0;
globalThis.fetch = async (url, opts) => {
  calls++;
  const payload = JSON.parse(opts.body);
  assert.equal(payload.store, false);
  assert.deepEqual(JSON.parse(payload.input).texts, texts);
  return Response.json({
    output: [
      {
        content: [
          {
            type: "output_text",
            text: JSON.stringify({
              first: { title: "A" },
              second: { title: "B" },
            }),
          },
        ],
      },
    ],
  });
};
for (let n = 0; n < 10; n++) assert.equal((await send()).status, 200);
assert.equal((await send()).status, 429);
assert.equal(calls, 10);
console.log("Cloud route, mocked requests, authentication and quotas passed");
import vm from "node:vm";
const element = () => ({ append() {}, setAttribute() {}, remove() {} });
const ctx = vm.createContext({
  document: { createElement: element, body: element() },
  setTimeout() {},
  AbortSignal,
  scorePlaces() {},
  save() {},
  mark() {},
  render() {},
  $: () => ({ hidden: true }),
});
vm.runInContext(readFileSync("web/jobs.js", "utf8"), ctx);
const blank = { quote: "", rating: 0 };
const role = {
  title: "Role",
  summary: "Overview",
  opportunity: "Learn",
  question: "Training?",
  flexibility: blank,
  career_growth: blank,
  work_life_balance: blank,
  benefits: blank,
};
ctx.fetch = async () => Response.json([role, role]);
const start = () => {
  ctx.m = ctx.makeJobs(texts.map(ctx.quickJob), "", false);
  ctx.db = { a: [ctx.m] };
  return ctx.refineJobs(ctx.m, texts, "", "cloud");
};
const first = start();
assert.equal(ctx.m.method, "Keyword estimates");
await first;
assert.equal(ctx.m.method, "Cloud AI");
const second = start();
ctx.m.w[0] = 99;
await second;
assert.equal(ctx.m.w[0], 99);
assert.equal(ctx.m.method, "Keyword estimates");
ctx.fetch = async () => new Response(null, { status: 503 });
await start();
assert.equal(ctx.m.method, "Keyword estimates");
console.log("Instant preview, refinement, edits and fallback passed");
