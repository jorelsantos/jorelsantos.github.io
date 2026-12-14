import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

var root = join(dirname(fileURLToPath(import.meta.url)), "..");
var checker = join(root, "tools/check_works.mjs");
var source = join(root, "data/works.json");

function run(file, extra) {
  var args = [checker, "--file", file];
  if (extra) args.push(extra);
  try {
    return {
      code: 0,
      out: execFileSync(process.execPath, args, {
        cwd: root,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }),
    };
  } catch (err) {
    return { code: err.status, out: String(err.stdout || "") + String(err.stderr || "") };
  }
}

function withCopy(edit) {
  var dir = mkdtempSync(join(tmpdir(), "works-"));
  var file = join(dir, "works.json");
  try {
    var data = JSON.parse(readFileSync(source, "utf8"));
    edit(data);
    writeFileSync(file, JSON.stringify(data));
    return run(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

var ok = run(source);
assert.equal(ok.code, 0, ok.out);

var missingTitle = withCopy(function (data) {
  delete data.entries[1].title;
});
assert.equal(missingTitle.code, 1, missingTitle.out);
assert.match(missingTitle.out, /vinland: missing title/);

var hobby = withCopy(function (data) {
  data.entries[1].tags = ["hobby"];
});
assert.equal(hobby.code, 1, hobby.out);
assert.match(hobby.out, /vinland: tag "hobby" is not allowed\. Allowed tags: work, school, tool, project/);

var badMonth = withCopy(function (data) {
  data.entries[1].start = "2026-13";
});
assert.equal(badMonth.code, 1, badMonth.out);
assert.match(badMonth.out, /vinland: start "2026-13" must be YYYY or YYYY-MM/);

var missingFile = withCopy(function (data) {
  data.entries[1].media[0].src = "assets/demos/vinland/web/missing.webp";
});
assert.equal(missingFile.code, 1, missingFile.out);
assert.match(missingFile.out, /vinland: file not found: assets\/demos\/vinland\/web\/missing\.webp/);

var badOrder = withCopy(function (data) {
  var first = data.entries[0];
  data.entries[0] = data.entries[1];
  data.entries[1] = first;
});
assert.equal(badOrder.code, 1, badOrder.out);
assert.match(badOrder.out, /order: file order is vinland, research-discovery-knowledge-graph, michigan-online, rabbit-hole but sorted order is research-discovery-knowledge-graph, vinland, michigan-online, rabbit-hole/);

var release = run(source, "--release");
assert.equal(release.code, 1, release.out);
assert.match(release.out, /release: Example at research-discovery-knowledge-graph.startMonth/);
assert.match(release.out, /release: Example at research-discovery-knowledge-graph.preview.placeholder/);
assert.match(release.out, /release: Example at vinland.startMonth/);
assert.match(release.out, /release: Example at michigan-online.preview.placeholder/);
assert.match(release.out, /release: Example at rabbit-hole.startMonth/);

console.log("check cases ok");
