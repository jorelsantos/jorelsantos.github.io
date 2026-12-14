import { gzipSync } from "node:zlib";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

var html = readFileSync("index.html");
var cssNames = ["css/tokens.css", "css/site.css"];
var css = cssNames.map(function (name) {
  return readFileSync(name);
});
var js = readFileSync("js/bar.js");

function gz(buf) {
  return gzipSync(buf).length;
}

var htmlGz = gz(html);
var cssGz = css.map(gz);
var jsGz = gz(js);
var cssSum = cssGz.reduce(function (sum, n) {
  return sum + n;
}, 0);
var transfer = htmlGz + cssSum + jsGz;
var concat = gz(Buffer.concat([html].concat(css).concat([js])));

console.log("html gzip bytes " + htmlGz);
cssNames.forEach(function (name, i) {
  console.log(name + " gzip bytes " + cssGz[i]);
});
console.log("js gzip bytes " + jsGz);
console.log("html+css gzip bytes " + (htmlGz + cssSum));
console.log("html+css+js gzip bytes (sum of files) " + transfer);
console.log("html+css+js gzip bytes (one blob) " + concat);

var fonts = 0;
var missingLicense = 0;
readdirSync("assets/fonts").forEach(function (name) {
  if (!name.endsWith(".woff2")) return;
  var size = statSync(join("assets/fonts", name)).size;
  fonts += size;
  var license = join("assets/fonts/licenses", name.replace(/\.woff2$/, ".txt"));
  var hasLicense = existsSync(license);
  if (!hasLicense) missingLicense += 1;
  console.log("font " + name + " " + size + " license " + (hasLicense ? license : "MISSING"));
});
console.log("fonts total bytes " + fonts);

var htmlCssLimit = 60 * 1000;
var fontLimit = 120 * 1000;
if (htmlGz + cssSum >= htmlCssLimit) {
  console.error("html+css gzip is over " + htmlCssLimit);
  process.exit(1);
}
if (fonts >= fontLimit) {
  console.error("fonts total is over " + fontLimit);
  process.exit(1);
}
if (missingLicense > 0) {
  console.error("a font is missing its license file");
  process.exit(1);
}
