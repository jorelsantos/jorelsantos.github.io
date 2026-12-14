import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

var root = join(dirname(fileURLToPath(import.meta.url)), "..");
var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var EN_DASH = "\u2013";
var LEGACY_PAGE_ORDER = [
  "research-discovery-knowledge-graph",
  "vinland",
  "rabbit-hole",
  "michigan-online",
];

export function parseDate(value) {
  if (typeof value !== "string") return null;
  var match = /^([0-9]{4})(?:-([0-9]{2}))?$/.exec(value);
  if (!match) return null;
  var month = match[2] ? Number(match[2]) : null;
  if (month !== null && (month < 1 || month > 12)) return null;
  return { year: Number(match[1]), month: month };
}

export function dateLabel(start, end) {
  var opened = parseDate(start);
  if (!opened) return "";
  if (end == null) {
    if (opened.month) return MONTHS[opened.month - 1] + " " + opened.year + EN_DASH + "Present";
    return String(opened.year) + EN_DASH + "Present";
  }
  var closed = parseDate(end);
  if (!closed) return "";
  if (opened.month && closed.month && opened.year === closed.year) {
    return MONTHS[opened.month - 1] + EN_DASH + MONTHS[closed.month - 1] + " " + opened.year;
  }
  if (!opened.month && !closed.month) return opened.year + EN_DASH + closed.year;
  var left = opened.month ? MONTHS[opened.month - 1] + " " + opened.year : String(opened.year);
  var right = closed.month ? MONTHS[closed.month - 1] + " " + closed.year : String(closed.year);
  return left + EN_DASH + right;
}

function monthRank(entry) {
  if (entry.startMonth && entry.startMonth !== "Example") return Number(entry.startMonth);
  var parsed = parseDate(entry.start);
  if (parsed && parsed.month) return parsed.month;
  return 99;
}

function legacyIndex(id) {
  var index = LEGACY_PAGE_ORDER.indexOf(id);
  return index === -1 ? null : index;
}

function compareEntries(a, b) {
  var yearA = parseDate(a.start).year;
  var yearB = parseDate(b.start).year;
  if (yearA !== yearB) return yearB - yearA;
  var rankA = monthRank(a);
  var rankB = monthRank(b);
  if (rankA !== rankB) return rankB - rankA;
  var legacyA = legacyIndex(a.id);
  var legacyB = legacyIndex(b.id);
  if (legacyA !== null && legacyB !== null && legacyA !== legacyB) return legacyA - legacyB;
  if (legacyA !== null && legacyB === null) return -1;
  if (legacyA === null && legacyB !== null) return 1;
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

export function sortEntries(entries) {
  return entries.slice().sort(compareEntries);
}

function unwrap(schema, rootSchema) {
  if (schema && schema.$ref) {
    var prefix = "#/$defs/";
    return rootSchema.$defs[schema.$ref.slice(prefix.length)];
  }
  return schema;
}

function typeName(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number") return Number.isInteger(value) ? "integer" : "number";
  return typeof value;
}

function isType(value, type) {
  var actual = typeName(value);
  if (type === "number") return actual === "number" || actual === "integer";
  if (type === "integer") return actual === "integer";
  if (type === "object") return actual === "object";
  return actual === type;
}

function entryId(data, path) {
  if (!data || path[0] !== "entries" || typeof path[1] !== "number") return null;
  var entry = data.entries && data.entries[path[1]];
  if (entry && typeof entry.id === "string" && entry.id.length) return entry.id;
  return "entries[" + path[1] + "]";
}

function place(data, path) {
  var id = entryId(data, path);
  var rest = path[0] === "entries" && typeof path[1] === "number" ? path.slice(2) : path;
  if (id) return rest.length ? id + "." + rest.join(".") : id;
  return path.join(".");
}

function missingMessage(data, path, key) {
  var id = entryId(data, path);
  var prefix = path[0] === "entries" && typeof path[1] === "number" ? path.slice(2) : path;
  var field = prefix.concat(key).join(".");
  if (id) return id + ": missing " + field;
  return place(data, path) + ": missing " + key;
}

function validate(value, schema, rootSchema, path, errors, data) {
  var node = unwrap(schema, rootSchema);
  if (!node) {
    errors.push(place(data, path) + ": unknown schema");
    return;
  }
  if (node.oneOf) {
    validateOneOf(value, node, rootSchema, path, errors, data);
    return;
  }
  if (node.type && !isType(value, node.type)) {
    errors.push(place(data, path) + " must be " + node.type);
    return;
  }
  if (Object.prototype.hasOwnProperty.call(node, "const") && value !== node.const) {
    errors.push(place(data, path) + " must be " + JSON.stringify(node.const));
    return;
  }
  if (node.enum && node.enum.indexOf(value) === -1) {
    var parent = path[path.length - 2];
    var id = entryId(data, path);
    if (parent === "tags" && id) {
      errors.push(id + ": tag " + JSON.stringify(value) + " is not allowed. Allowed tags: " + node.enum.join(", "));
    } else {
      errors.push(place(data, path) + " " + JSON.stringify(value) + " is not allowed (" + node.enum.join(", ") + ")");
    }
    return;
  }
  if (node.pattern && typeof value === "string" && !new RegExp(node.pattern).test(value)) {
    var field = path[path.length - 1];
    var owner = entryId(data, path);
    if ((field === "start" || field === "end" || field === "startMonth") && owner) {
      var expect = field === "startMonth" ? "01 to 12, or Example" : "YYYY or YYYY-MM";
      errors.push(owner + ": " + field + " " + JSON.stringify(value) + " must be " + expect);
    } else {
      errors.push(place(data, path) + " " + JSON.stringify(value) + " must match " + node.pattern);
    }
    return;
  }
  if (typeof node.minLength === "number" && typeof value === "string" && value.length < node.minLength) {
    errors.push(place(data, path) + " is empty");
    return;
  }
  if (typeof node.minimum === "number" && typeof value === "number" && value < node.minimum) {
    errors.push(place(data, path) + " must be at least " + node.minimum);
  }
  if (node.type === "object") {
    validateObject(value, node, rootSchema, path, errors, data);
    return;
  }
  if (node.type === "array") {
    validateArray(value, node, rootSchema, path, errors, data);
  }
}

function branchPreference(value, branches, rootSchema) {
  var picked = [];
  branches.forEach(function (branch, index) {
    var node = unwrap(branch, rootSchema);
    if (!node) return;
    if (node.properties && node.properties.type && node.properties.type.const && value && value.type === node.properties.type.const) {
      picked.push(index);
    }
  });
  if (picked.length) return picked;
  if (value && Object.prototype.hasOwnProperty.call(value, "placeholder")) {
    branches.forEach(function (branch, index) {
      var node = unwrap(branch, rootSchema);
      if (node && node.required && node.required.indexOf("placeholder") !== -1) picked.push(index);
    });
  } else if (value && Object.prototype.hasOwnProperty.call(value, "src") && !value.type) {
    branches.forEach(function (branch, index) {
      var node = unwrap(branch, rootSchema);
      if (node && node.required && node.required.indexOf("src") !== -1) picked.push(index);
    });
  } else if (value === null) {
    branches.forEach(function (branch, index) {
      var node = unwrap(branch, rootSchema);
      if (node && node.type === "null") picked.push(index);
    });
  } else if (typeof value === "string") {
    branches.forEach(function (branch, index) {
      var node = unwrap(branch, rootSchema);
      if (node && node.type === "string") picked.push(index);
    });
  }
  return picked;
}

function validateOneOf(value, node, rootSchema, path, errors, data) {
  var reports = node.oneOf.map(function () {
    return [];
  });
  node.oneOf.forEach(function (branch, index) {
    validate(value, branch, rootSchema, path, reports[index], data);
  });
  var matches = reports.filter(function (report) {
    return report.length === 0;
  });
  if (matches.length === 1) return;
  if (matches.length > 1) {
    errors.push(place(data, path) + " matches more than one schema");
    return;
  }
  var preferred = branchPreference(value, node.oneOf, rootSchema);
  var chosen = reports;
  if (preferred.length) {
    chosen = preferred.map(function (index) {
      return reports[index];
    });
  }
  chosen.sort(function (a, b) {
    return a.length - b.length;
  });
  chosen[0].forEach(function (message) {
    errors.push(message);
  });
}

function validateObject(value, node, rootSchema, path, errors, data) {
  if (typeName(value) !== "object") {
    errors.push(place(data, path) + " must be an object");
    return;
  }
  var props = node.properties || {};
  if (node.required) {
    node.required.forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(value, key)) {
        errors.push(missingMessage(data, path, key));
      }
    });
  }
  if (node.additionalProperties === false) {
    Object.keys(value).forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(props, key)) {
        errors.push(place(data, path) + ": unknown field " + key);
      }
    });
  }
  Object.keys(props).forEach(function (key) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      validate(value[key], props[key], rootSchema, path.concat(key), errors, data);
    }
  });
}

function validateArray(value, node, rootSchema, path, errors, data) {
  if (!Array.isArray(value)) {
    errors.push(place(data, path) + " must be an array");
    return;
  }
  if (typeof node.minItems === "number" && value.length < node.minItems) {
    errors.push(place(data, path) + " needs at least " + node.minItems);
  }
  if (node.uniqueItems) {
    var seen = [];
    value.forEach(function (item) {
      var key = JSON.stringify(item);
      if (seen.indexOf(key) !== -1) errors.push(place(data, path) + " has a duplicate");
      seen.push(key);
    });
  }
  if (node.items) {
    value.forEach(function (item, index) {
      validate(item, node.items, rootSchema, path.concat(index), errors, data);
    });
  }
}

function repoFile(rel) {
  if (typeof rel !== "string" || rel.length === 0) return "empty path";
  if (rel.charAt(0) === "/" || rel.indexOf("\\") !== -1) return "path is not in the repo: " + rel;
  var parts = rel.split("/");
  if (parts.indexOf("..") !== -1 || parts.indexOf("") !== -1) return "path is not in the repo: " + rel;
  if (!existsSync(join(root, rel))) return "file not found: " + rel;
  return "";
}

function pushFile(errors, id, rel) {
  var problem = repoFile(rel);
  if (problem) errors.push(id + ": " + problem);
}

function checkFiles(entry, errors) {
  if (!entry || typeof entry.id !== "string") return;
  var media = Array.isArray(entry.media) ? entry.media : [];
  media.forEach(function (item) {
    if (!item || typeof item !== "object") return;
    if (item.type === "image") pushFile(errors, entry.id, item.src);
    if (item.type === "video") {
      pushFile(errors, entry.id, item.poster);
      var types = [];
      var sources = Array.isArray(item.sources) ? item.sources : [];
      sources.forEach(function (source) {
        if (source && typeof source.type === "string") types.push(source.type);
        if (source) pushFile(errors, entry.id, source.src);
      });
      if (types.indexOf("video/webm") === -1 || types.indexOf("video/mp4") === -1) {
        errors.push(entry.id + ": video needs webm and mp4 sources");
      }
    }
  });
  if (entry.preview && typeof entry.preview.src === "string") pushFile(errors, entry.id, entry.preview.src);
}

function checkMonths(entry, errors) {
  if (!entry || typeof entry.start !== "string") return;
  var parsed = parseDate(entry.start);
  if (!parsed || typeof entry.startMonth !== "string") return;
  if (entry.startMonth === "Example") {
    if (parsed.month) errors.push(entry.id + ": startMonth is Example but start includes a month");
    return;
  }
  if (!/^(?:0[1-9]|1[0-2])$/.test(entry.startMonth)) return;
  if (parsed.month !== Number(entry.startMonth)) {
    errors.push(entry.id + ": startMonth " + JSON.stringify(entry.startMonth) + " does not match start " + JSON.stringify(entry.start));
  }
}

function collectExamples(value, path, id, examples) {
  if (typeof value === "string") {
    if (value === "Example") examples.push(id + (path ? "." + path : ""));
    return;
  }
  if (Array.isArray(value)) {
    value.forEach(function (item, index) {
      collectExamples(item, path ? path + "." + index : String(index), id, examples);
    });
    return;
  }
  if (value && typeof value === "object") {
    Object.keys(value).forEach(function (key) {
      if (key === "id") return;
      collectExamples(value[key], path ? path + "." + key : key, id, examples);
    });
  }
}

export function checkWorks(data, schema) {
  var errors = [];
  validate(data, schema, schema, [], errors, data);
  var entries = data && Array.isArray(data.entries) ? data.entries : [];
  var seen = {};
  entries.forEach(function (entry) {
    if (!entry || typeof entry.id !== "string") return;
    if (seen[entry.id]) errors.push("duplicate id " + JSON.stringify(entry.id));
    seen[entry.id] = true;
    checkMonths(entry, errors);
    checkFiles(entry, errors);
  });
  var labels = [];
  var order = [];
  var canSort = entries.length > 0 && entries.every(function (entry) {
    return entry && parseDate(entry.start) && (entry.end == null || parseDate(entry.end)) && typeof entry.id === "string";
  });
  if (canSort) {
    entries.forEach(function (entry) {
      labels.push(entry.id + " " + dateLabel(entry.start, entry.end));
    });
    var sorted = sortEntries(entries).map(function (entry) {
      return entry.id;
    });
    order = entries.map(function (entry) {
      return entry.id;
    });
    if (order.join("\n") !== sorted.join("\n")) {
      errors.push("order: file order is " + order.join(", ") + " but sorted order is " + sorted.join(", "));
    }
  }
  var examples = [];
  entries.forEach(function (entry) {
    if (!entry || typeof entry !== "object") return;
    var id = typeof entry.id === "string" && entry.id.length ? entry.id : "entry";
    collectExamples(entry, "", id, examples);
  });
  return { errors: errors, examples: examples, labels: labels, order: order };
}

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function argument(name) {
  var index = process.argv.indexOf(name);
  if (index === -1) return "";
  return process.argv[index + 1] || "";
}

function main() {
  var release = process.argv.indexOf("--release") !== -1;
  var dataFile = argument("--file") || join(root, "data/works.json");
  var schemaFile = argument("--schema") || join(root, "data/works.schema.json");
  var data;
  var schema;
  try {
    data = readJson(dataFile);
    schema = readJson(schemaFile);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  var report = checkWorks(data, schema);
  if (report.labels.length) {
    console.log("labels");
    report.labels.forEach(function (line) {
      console.log(line);
    });
  }
  if (report.order.length) {
    console.log("order");
    report.order.forEach(function (id) {
      console.log(id);
    });
  }
  if (report.examples.length) {
    console.log("examples");
    report.examples.forEach(function (field) {
      console.log(field);
    });
  }
  report.errors.forEach(function (message) {
    console.error(message);
  });
  if (release) {
    report.examples.forEach(function (field) {
      console.error("release: Example at " + field);
    });
  }
  if (report.errors.length || (release && report.examples.length)) process.exit(1);
}

var invoked = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invoked) main();
