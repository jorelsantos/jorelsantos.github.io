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
