import { spawnSync } from "node:child_process";
import { inflateSync } from "node:zlib";

var PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function paeth(a, b, c) {
  var p = a + b - c;
  var pa = Math.abs(p - a);
  var pb = Math.abs(p - b);
  var pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodePng(buf) {
  if (!buf.subarray(0, 8).equals(PNG_SIG)) throw new Error("not a png");
  var off = 8;
  var width = 0;
  var height = 0;
  var color = 0;
  var chunks = [];
  while (off < buf.length) {
    var len = buf.readUInt32BE(off);
    var type = buf.toString("ascii", off + 4, off + 8);
    var data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      color = data[9];
    } else if (type === "IDAT") {
      chunks.push(data);
    } else if (type === "IEND") {
      break;
    }
    off += 12 + len;
  }
  var inflated = inflateSync(Buffer.concat(chunks));
  var channels = color === 6 ? 4 : 3;
  if (color !== 6 && color !== 2) throw new Error("png color " + color);
  var raw = Buffer.alloc(width * height * 4);
  var src = 0;
  var prev = Buffer.alloc(width * channels);
  var y = 0;
  while (y < height) {
    var filter = inflated[src];
    src += 1;
    var row = Buffer.alloc(width * channels);
    var x = 0;
    while (x < row.length) {
      var left = x >= channels ? row[x - channels] : 0;
      var up = prev[x];
      var ul = x >= channels ? prev[x - channels] : 0;
      var v = inflated[src];
      if (filter === 0) row[x] = v;
      else if (filter === 1) row[x] = (v + left) & 255;
      else if (filter === 2) row[x] = (v + up) & 255;
      else if (filter === 3) row[x] = (v + ((left + up) >> 1)) & 255;
      else if (filter === 4) row[x] = (v + paeth(left, up, ul)) & 255;
      else throw new Error("png filter " + filter);
      src += 1;
      x += 1;
    }
    var dx = 0;
    var ox = y * width * 4;
    while (dx < width) {
      var s = dx * channels;
      raw[ox + dx * 4] = row[s];
      raw[ox + dx * 4 + 1] = row[s + 1];
      raw[ox + dx * 4 + 2] = row[s + 2];
      raw[ox + dx * 4 + 3] = channels === 4 ? row[s + 3] : 255;
      dx += 1;
    }
    prev = row;
    y += 1;
  }
  return { w: width, h: height, data: raw };
}

export function readRgba(path) {
  var probe = spawnSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height", "-of", "csv=p=0", path
  ], { encoding: "utf8" });
  if (!probe.stdout) {
    throw new Error("ffprobe " + path + " " + (probe.error ? probe.error.message : probe.stderr));
  }
  var parts = probe.stdout.trim().split(",");
  var w = Number(parts[0]);
  var h = Number(parts[1]);
  var raw = spawnSync("ffmpeg", [
    "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"
  ], { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
  if (raw.status !== 0) throw new Error("ffmpeg " + path);
  return { w: w, h: h, data: raw.stdout };
}

export function compositeNavy(img) {
  var out = Buffer.from(img.data);
  var navyR = 6;
  var navyG = 47;
  var navyB = 102;
  var i = 0;
  while (i < out.length) {
    var a = out[i + 3] / 255;
    out[i] = Math.round(out[i] * a + navyR * (1 - a));
    out[i + 1] = Math.round(out[i + 1] * a + navyG * (1 - a));
    out[i + 2] = Math.round(out[i + 2] * a + navyB * (1 - a));
    out[i + 3] = 255;
    i += 4;
  }
  return { w: img.w, h: img.h, data: out };
}

export function colorfulness(img) {
  var sum = 0;
  var n = img.w * img.h;
  var i = 0;
  while (i < n) {
    var o = i * 4;
    var r = img.data[o];
    var g = img.data[o + 1];
    var b = img.data[o + 2];
    var max = r > g ? r : g;
    if (b > max) max = b;
    var min = r < g ? r : g;
    if (b < min) min = b;
    sum += max - min;
    i += 1;
  }
  return sum / n;
}

var FOAM = [230, 255, 246];
var MID = [11, 92, 181];
var DARK = [6, 47, 102];

function segDist(r, g, b, ax, ay, az, bx, by, bz) {
  var abx = bx - ax;
  var aby = by - ay;
  var abz = bz - az;
  var den = abx * abx + aby * aby + abz * abz;
  var t = ((r - ax) * abx + (g - ay) * aby + (b - az) * abz) / den;
  if (t < 0) t = 0;
  if (t > 1) t = 1;
  var dx = ax + abx * t - r;
  var dy = ay + aby * t - g;
  var dz = az + abz * t - b;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function paletteShare(img, limit) {
  var close = 0;
  var n = img.w * img.h;
  var i = 0;
  while (i < n) {
    var o = i * 4;
    var dm = segDist(img.data[o], img.data[o + 1], img.data[o + 2], FOAM[0], FOAM[1], FOAM[2], MID[0], MID[1], MID[2]);
    var dd = segDist(img.data[o], img.data[o + 1], img.data[o + 2], FOAM[0], FOAM[1], FOAM[2], DARK[0], DARK[1], DARK[2]);
    if ((dm < dd ? dm : dd) <= limit) close += 1;
    i += 1;
  }
  return close / n;
}

export function dotScores(img) {
  var samples = [];
  var x0 = Math.floor(img.w * 0.2);
  var y0 = Math.floor(img.h * 0.08);
  var i = 0;
  while (i < 160) {
    var x = Math.round(x0 + i * 0.7071);
    var y = Math.round(y0 + i * 0.7071);
    if (x >= img.w || y >= img.h) break;
    var o = (y * img.w + x) * 4;
    samples.push(0.2126 * img.data[o] + 0.7152 * img.data[o + 1] + 0.0722 * img.data[o + 2]);
    i += 1;
  }
  var sum = 0;
  var k = 0;
  while (k < samples.length) {
    sum += samples[k];
    k += 1;
  }
  var mean = sum / samples.length;
  function corr(lag) {
    var num = 0;
    var den = 0;
    var j = 0;
    while (j < samples.length - lag) {
      num += (samples[j] - mean) * (samples[j + lag] - mean);
      j += 1;
    }
    j = 0;
    while (j < samples.length) {
      den += (samples[j] - mean) * (samples[j] - mean);
      j += 1;
    }
    return den === 0 ? 0 : num / den;
  }
  return { c2: corr(2), c4: corr(4), c6: corr(6), n: samples.length };
}

export function meanAbs(a, b, x, y, w, h, stride) {
  var sum = 0;
  var n = 0;
  var row = 0;
  while (row < h) {
    var col = 0;
    var o = ((y + row) * stride + x) * 4;
    while (col < w) {
      sum += Math.abs(a[o] - b[o]);
      sum += Math.abs(a[o + 1] - b[o + 1]);
      sum += Math.abs(a[o + 2] - b[o + 2]);
      o += 4;
      n += 3;
      col += 1;
    }
    row += 1;
  }
  return sum / n;
}

export function opaqueDiff(pngA, pngB) {
  var a = decodePng(pngA);
  var b = decodePng(pngB);
  if (a.w !== b.w || a.h !== b.h) return 999;
  var sum = 0;
  var n = 0;
  var i = 0;
  while (i < a.data.length) {
    if (a.data[i + 3] > 200 && b.data[i + 3] > 200) {
      sum += Math.abs(a.data[i] - b.data[i]);
      sum += Math.abs(a.data[i + 1] - b.data[i + 1]);
      sum += Math.abs(a.data[i + 2] - b.data[i + 2]);
      n += 3;
    }
    i += 4;
  }
  return n === 0 ? 0 : sum / n;
}
