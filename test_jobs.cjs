const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync("web/jobs.js", "utf8"), ctx);
const { quickJob, makeJobs, sharedWeights } = ctx;
const compare = (a, b, goal = "") =>
  makeJobs([quickJob(a, 0), quickJob(b, 1)], goal, false);
const job = compare(
  "A\n$60k. Remote position. Mentorship.",
  "B\n$80,000. On-site only.",
  "I value remote work",
);
assert.equal(job.o[0].r[0], 8);
assert.equal(job.o[1].r[0], 10);
assert.equal(sharedWeights(job)[1], 60);
assert.equal(sharedWeights(job)[2], 0);
assert.equal(sharedWeights(compare("A\n$30/hour", "B\n$80k"))[0], 0);
assert.equal(sharedWeights(compare("A", "B")).some(Boolean), false);
const mock = {
  title: "Analyst",
  summary: "Build tools",
  opportunity: "Learn",
  question: "Hours?",
  flexibility: { quote: "Fully remote", rating: 9 },
  career_growth: { quote: "Invented mentorship", rating: 10 },
  work_life_balance: { quote: "", rating: 0 },
  benefits: { quote: "Dental coverage", rating: 11 },
};
ctx.askModel = async () => JSON.stringify(mock);
ctx.aiJob("Analyst\nFully remote. Dental coverage.", 0, "", {}).then((o) => {
  assert.deepEqual([...o.r], [null, 9, null, null, 7]);
  assert.equal(o.evidence[2], "");
  assert.equal(o.sources[4], "Keyword");
  console.log("Comparison and simulated AI evidence checks passed");
});
