const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm");
const ctx = vm.createContext({});
for (const file of ["geodata", "places", "jobs"])
  vm.runInContext(fs.readFileSync("web/" + file + ".js", "utf8"), ctx);
for (const [text, expected] of [
  ["Location: Boston, MA", "Boston, MA, USA"],
  ["Product designer in New York, NY", "New York, NY, USA"],
  ["London, UK", "London, United Kingdom"],
  ["Tokyo, Japan", "Tokyo, Japan"],
  ["Berlin or Paris", ""],
  ["Fully remote", "Remote"],
  ["Software intern", ""],
])
  assert.equal(ctx.suggestLocation(text), expected, text);
const map = {
  preferred: "London",
  o: ["London", "Boston", "Remote"].map((place) => ({ place, r: [] })),
  p: [],
  w: [],
};
ctx.scorePlaces(map);
assert.deepEqual(
  map.o.map((o) => o.r[0]),
  [10, 0, null],
);
assert.equal(ctx.sharedWeights(map)[0], 0);
map.o[2].place = "Tokyo";
ctx.scorePlaces(map);
assert.equal(ctx.sharedWeights(map)[0], 60);
assert.equal(map.p.length, 1);
console.log("Location parsing and scoring passed");
