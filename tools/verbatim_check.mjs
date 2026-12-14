import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

var root = join(dirname(fileURLToPath(import.meta.url)), "..");

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    })
    .replace(/&#([0-9]+);/g, function (_, num) {
      return String.fromCharCode(Number(num));
    });
}

function textContent(fragment) {
  var withoutLead = fragment.replace(/<span class="lead">[\s\S]*?<\/span>/g, "");
  var withoutTags = withoutLead.replace(/<[^>]+>/g, "");
  return decodeEntities(withoutTags).replace(/\s+/g, " ").trim();
}

function attrAll(fragment, name) {
  var pattern = new RegExp("\\b" + name + '="([^"]*)"', "g");
  var found = [];
  var match = pattern.exec(fragment);
  while (match) {
    found.push(decodeEntities(match[1]));
    match = pattern.exec(fragment);
  }
  return found;
}

function stringsFromLegacy(html) {
  var start = html.indexOf('<div class="worklist">');
  var end = html.indexOf('<section id="photography">');
  var work = html.slice(start, end).replace(/<!--[\s\S]*?-->/g, "");
  var parts = work.split('<details class="entry">').slice(1);
  var needed = [];
  parts.forEach(function (part) {
    needed.push(textContent(part.match(/<h3 class="etitle">([\s\S]*?)<\/h3>/)[1]));
    needed.push(textContent(part.match(/<p class="teaser">([\s\S]*?)<\/p>/)[1]));
    needed.push(textContent(part.match(/<p class="tags">([\s\S]*?)<\/p>/)[1]));
    var paragraphs = part.match(/<p>([\s\S]*?)<\/p>/g) || [];
    paragraphs.forEach(function (paragraph) {
      var lead = paragraph.match(/<span class="lead">([^<]+)<\/span>/);
      if (!lead) return;
      if (lead[1] === "Context" || lead[1] === "What I did" || lead[1] === "Results") {
        needed.push(textContent(paragraph));
      }
    });
    attrAll(part, "alt").forEach(function (alt) {
      if (alt) needed.push(alt);
    });
    var captions = part.match(/<figcaption>([\s\S]*?)<\/figcaption>/g) || [];
    captions.forEach(function (caption) {
      needed.push(textContent(caption));
    });
    var hints = part.match(/<p class="demo-strip-hint">[\s\S]*?<\/p>/g) || [];
    hints.forEach(function (hint) {
      needed.push(textContent(hint));
    });
    attrAll(part, "aria-label").forEach(function (label) {
      if (label) needed.push(label);
    });
  });
  return needed;
}

function collect(value, out) {
  if (typeof value === "string") {
    out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    var strings = value.every(function (item) {
      return typeof item === "string";
    });
    value.forEach(function (item) {
      collect(item, out);
    });
    if (value.length && strings) out.push(value.join(" \u00b7 "));
    return;
  }
  if (value && typeof value === "object") {
    Object.keys(value).forEach(function (key) {
      collect(value[key], out);
    });
  }
}

var legacy = readFileSync(join(root, "legacy/index.html"), "utf8");
var works = JSON.parse(readFileSync(join(root, "data/works.json"), "utf8"));
var needed = stringsFromLegacy(legacy);
var haystack = [];
collect(works, haystack);
var missing = [];
needed.forEach(function (text) {
  var found = haystack.some(function (value) {
    return value === text;
  });
  if (!found) missing.push(text);
});
console.log("checked " + needed.length + " strings");
console.log("missing " + missing.length);
missing.forEach(function (text) {
  console.error("missing: " + text);
});
if (missing.length) process.exit(1);
