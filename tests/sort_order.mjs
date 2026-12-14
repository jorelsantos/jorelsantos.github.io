import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { dateLabel, sortEntries } from "../tools/check_works.mjs";

var root = join(dirname(fileURLToPath(import.meta.url)), "..");
var entries = JSON.parse(readFileSync(join(root, "data/works.json"), "utf8")).entries;

var ids = entries.map(function (entry) {
  return entry.id;
});
assert.deepEqual(sortEntries(entries).map(function (entry) {
  return entry.id;
}), ids);

assert.deepEqual(entries.map(function (entry) {
  return dateLabel(entry.start, entry.end);
}), [
  "2026\u2013Present",
  "2026\u2013Present",
  "Jan\u2013Apr 2026",
  "2025\u2013Present",
]);

function keys(list) {
  return list.map(function (entry) {
    return { id: entry.id, start: entry.start, startMonth: entry.startMonth };
  });
}

var withFuture = keys(entries);
withFuture.push({ id: "future-role", start: "2027-01", startMonth: "01" });
var futureOrder = sortEntries(withFuture).map(function (entry) {
  return entry.id;
});
assert.equal(futureOrder[0], "future-role");

var withDecember = keys(entries);
withDecember.push({ id: "late-2026", start: "2026-12", startMonth: "12" });
assert.deepEqual(sortEntries(withDecember).map(function (entry) {
  return entry.id;
}), [
  "research-discovery-knowledge-graph",
  "vinland",
  "late-2026",
  "michigan-online",
  "rabbit-hole",
]);

console.log("sort order ok");
console.log(futureOrder.join(", "));
