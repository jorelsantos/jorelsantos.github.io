import { gzipSync } from "node:zlib";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

var html = readFileSync("index.html");
var cssNames = ["css/tokens.css", "css/site.css"];
var css = cssNames.map(function (name) {
  return readFileSync(name);
});
var jsNames = ["js/bar.js", "js/hero.js", "js/works-model.js", "js/list.js", "js/media.js"];
var jsFiles = jsNames.map(function (name) {
  return readFileSync(name);
});

function gz(buf) {
  return gzipSync(buf).length;
}

var htmlGz = gz(html);
var cssGz = css.map(gz);
var jsGz = jsFiles.map(gz);
var cssSum = cssGz.reduce(function (sum, n) {
  return sum + n;
}, 0);
var jsSum = jsGz.reduce(function (sum, n) {
  return sum + n;
}, 0);
var transfer = htmlGz + cssSum + jsSum;
var concat = gz(Buffer.concat([html].concat(css).concat(jsFiles)));

console.log("html gzip bytes " + htmlGz);
cssNames.forEach(function (name, i) {
  console.log(name + " gzip bytes " + cssGz[i]);
});
jsNames.forEach(function (name, i) {
  console.log(name + " gzip bytes " + jsGz[i]);
});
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

var pageLimit = 60 * 1000;
var fontLimit = 120 * 1000;
if (transfer >= pageLimit) {
  console.error("html+css+js gzip is over " + pageLimit);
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

function fileSize(path) {
  return statSync(path).size;
}

var deskNames = ["land.webp", "landL.webp", "sky.webp", "skyL.webp", "mask.webp"];
var phoneNames = ["land-phone.webp", "landL-phone.webp", "sky-phone.webp", "skyL-phone.webp", "mask-phone.webp"];
var deskTex = 0;
var phoneTex = 0;
deskNames.forEach(function (name) {
  var size = fileSize(join("assets/hero", name));
  deskTex += size;
  console.log("texture " + name + " " + size);
});
phoneNames.forEach(function (name) {
  var size = fileSize(join("assets/hero", name));
  phoneTex += size;
  console.log("texture " + name + " " + size);
});
console.log("textures desktop bytes " + deskTex);
console.log("textures phone bytes " + phoneTex);

var poster = fileSize("assets/hero/poster.webp");
var posterPhone = fileSize("assets/hero/poster-phone.webp");
console.log("poster.webp " + poster);
console.log("poster-phone.webp " + posterPhone);

var deskLimit = 900 * 1024;
var phoneLimit = 450 * 1024;
if (deskTex >= deskLimit) {
  console.error("desktop textures are over " + deskLimit);
  process.exit(1);
}
if (phoneTex >= phoneLimit) {
  console.error("phone textures are over " + phoneLimit);
  process.exit(1);
}
if (poster >= 150 * 1024) {
  console.error("poster.webp is over 150KB");
  process.exit(1);
}
if (posterPhone >= 80 * 1024) {
  console.error("poster-phone.webp is over 80KB");
  process.exit(1);
}
