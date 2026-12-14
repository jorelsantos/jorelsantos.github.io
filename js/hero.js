// States: poster (still), live (drawing), paused (context kept, loop stopped).
// .hero-stage is the layer under the fade. U8 paints the B5 field there.
var CFG = {
  pitch: 4,
  pace: 48,
  radius: 140,
  reveal: 1,
  ease: 7,
  follow: 16,
  gamma: 1.8,
  toneS: 0.4,
  darkCut: 0.55,
  revealSat: 1,
  revealVib: 1.6,
  black: 0,
  white: 1,
  skyH: 0.53,
  solidSky: 0.385,
  lo: 0,
  hi: 1,
  sceneW: 2560,
  sceneH: 1600,
  inkMid: [11 / 255, 92 / 255, 181 / 255],
  inkDark: [6 / 255, 47 / 255, 102 / 255]
};

var BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21
];

var VS = [
  "#version 300 es",
  "in vec2 a;",
  "void main(){ gl_Position = vec4(a, 0.0, 1.0); }"
].join("\n");

var FS = [
  "#version 300 es",
  "precision highp float;",
  "precision highp int;",
  "uniform sampler2D tLand, tLandL, tSky, tSkyL, tMask, tBayer;",
  "uniform vec3 uInkM, uInkD;",
  "uniform vec2 uRes, uOff, uSize, uMouse;",
  "uniform float uPitch, uPhase, uSkyH, uSolid, uLo, uHi, uR, uMix;",
  "uniform float uFade0, uFade1, uFadeMode;",
  "uniform float uGamma, uToneS, uDarkCut, uRSat, uRVib, uBlackP, uWhiteP;",
  "out vec4 fragColor;",
  "const float C45 = 0.70710678;",
  "const float PI = 3.14159265;",
  "uint asUint(int v){",
  "  uint u = uint(v & 2147483647);",
  "  if (v < 0) u += 2147483648u;",
  "  return u;",
  "}",
  "float cellHash(int ix, int iy){",
  "  uint h = asUint(ix) * 374761393u + asUint(iy) * 668265263u;",
  "  h = (h ^ (h >> 13u)) * 1274126177u;",
  "  h = h ^ (h >> 16u);",
  "  return float(h & 16777215u) / 16777216.0;",
  "}",
  "float bayerOf(int ix, int iy){",
  "  int x = ix & 7;",
  "  int y = iy & 7;",
  "  return texelFetch(tBayer, ivec2(x, y), 0).r * 255.0;",
  "}",
  "float tone(float Ln){",
  "  Ln = pow(clamp((Ln - uBlackP) / (uWhiteP - uBlackP), 0.0, 1.0), uGamma / 1.35);",
  "  float sm = Ln * Ln * (3.0 - 2.0 * Ln);",
  "  return mix(Ln, sm, uToneS);",
  "}",
  "vec3 revealColor(vec3 c){",
  "  float l = dot(c, vec3(0.299, 0.587, 0.114));",
  "  vec3 g = vec3(l);",
  "  vec3 s = g + (c - g) * (1.0 + uRSat);",
  "  float mx = max(s.r, max(s.g, s.b));",
  "  float mn = min(s.r, min(s.g, s.b));",
  "  float sat = clamp((mx - mn) / max(mx, 0.0001), 0.0, 1.0);",
  "  vec3 v = g + (s - g) * (1.0 + uRVib * (1.0 - sat) * (1.0 - sat));",
  "  float m2 = max(v.r, max(v.g, v.b));",
  "  float n2 = min(v.r, min(v.g, v.b));",
  "  float t = 1.0;",
  "  if (m2 > 1.0) t = min(t, (1.0 - l) / max(m2 - l, 0.0001));",
  "  if (n2 < 0.0) t = min(t, l / max(l - n2, 0.0001));",
  "  return clamp(g + (v - g) * t, 0.0, 1.0);",
  "}",
  "float sceneL(vec2 uv){",
  "  vec2 s = vec2(fract(uv.x - uPhase), uv.y / uSkyH);",
  "  if (uv.y < uSolid) return texture(tSkyL, s).r;",
  "  float l = texture(tLandL, uv).r;",
  "  float a = texture(tMask, uv).r;",
  "  if (a > 0.002 && uv.y < uSkyH) l = mix(l, texture(tSkyL, s).r, a);",
  "  return l;",
  "}",
  "vec3 sceneC(vec2 uv){",
  "  vec2 s = vec2(fract(uv.x - uPhase), uv.y / uSkyH);",
  "  if (uv.y < uSolid) return texture(tSky, s).rgb;",
  "  vec3 c = texture(tLand, uv).rgb;",
  "  float a = texture(tMask, uv).r;",
  "  if (a > 0.002 && uv.y < uSkyH) c = mix(c, texture(tSky, s).rgb, a);",
  "  return c;",
  "}",
  "void main(){",
  "  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);",
  "  vec2 uv = clamp((p - uOff) / uSize, 0.0, 1.0);",
  "  vec2 g = vec2(p.x * C45 + p.y * C45, -p.x * C45 + p.y * C45) / uPitch;",
  "  vec2 g0 = floor(g + 0.5);",
  "  float base = pow(clamp((sceneL(uv) - uLo) / (uHi - uLo), 0.0, 1.0), 1.35);",
  "  float Ln = tone(base);",
  "  float RM = sqrt((1.0 - Ln) / PI) * 1.05;",
  "  float RD = sqrt(clamp((uDarkCut - Ln) / uDarkCut, 0.0, 1.0) / PI) * 1.05;",
  "  float r = length(g - g0);",
  "  float aa = 0.8 / uPitch;",
  "  float mM = 1.0 - smoothstep(RM - aa, RM + aa, r);",
  "  float mD = 1.0 - smoothstep(RD - aa, RD + aa, r);",
  "  vec3 paper = vec3(230.0, 255.0, 246.0) / 255.0;",
  "  vec3 col = mix(mix(paper, uInkM, mM), uInkD, mD);",
  "  if (uMix > 0.001){",
  "    float x = length(p - uMouse) / uR;",
  "    float fa = exp(-2.6 * x * x) * (1.0 - smoothstep(0.9, 1.4, x));",
  "    float fr = fa * uMix;",
  "    if (fr > 0.001) col = mix(col, revealColor(sceneC(uv)), fr);",
  "  }",
  "  float fade = 1.0;",
  "  if (p.y > uFade0){",
  "    float t = clamp((p.y - uFade0) / max(uFade1 - uFade0, 1.0), 0.0, 1.0);",
  "    if (uFadeMode < 0.5){",
  "      float m = mix(1.04, -0.04, t);",
  "      int ix = int(g0.x);",
  "      int iy = int(g0.y);",
  "      float bv = (bayerOf(ix, iy) + 0.5) / 64.0;",
  "      float nse = 0.85 * bv + 0.15 * cellHash(ix, iy);",
  "      float Th = 0.20 + 0.60 * nse;",
  "      fade = clamp((m - Th) / 0.36 + 0.5, 0.0, 1.0);",
  "    } else if (t < 0.45) {",
  "      fade = mix(1.0, 0.65, t / 0.45);",
  "    } else {",
  "      fade = mix(0.65, 0.0, (t - 0.45) / 0.55);",
  "    }",
  "  }",
  "  fragColor = vec4(col, fade);",
  "}"
].join("\n");

// Quiet frames redraw only the sky. The upper sky is a solid mask, so it uses
// this smaller program. The horizon band stays on the full program.
var SKY_FS = [
  "#version 300 es",
  "precision highp float;",
  "uniform sampler2D tSkyL;",
  "uniform vec3 uInkM, uInkD;",
  "uniform vec2 uRes, uOff, uSize;",
  "uniform float uPitch, uPhase, uSkyH, uLo, uHi;",
  "uniform float uGamma, uToneS, uDarkCut, uBlackP, uWhiteP;",
  "out vec4 fragColor;",
  "const float C45 = 0.70710678;",
  "const float PI = 3.14159265;",
  "float tone(float Ln){",
  "  Ln = pow(clamp((Ln - uBlackP) / (uWhiteP - uBlackP), 0.0, 1.0), uGamma / 1.35);",
  "  float sm = Ln * Ln * (3.0 - 2.0 * Ln);",
  "  return mix(Ln, sm, uToneS);",
  "}",
  "void main(){",
  "  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);",
  "  vec2 uv = clamp((p - uOff) / uSize, 0.0, 1.0);",
  "  vec2 g = vec2(p.x * C45 + p.y * C45, -p.x * C45 + p.y * C45) / uPitch;",
  "  vec2 g0 = floor(g + 0.5);",
  "  vec2 s = vec2(fract(uv.x - uPhase), uv.y / uSkyH);",
  "  float base = pow(clamp((texture(tSkyL, s).r - uLo) / (uHi - uLo), 0.0, 1.0), 1.35);",
  "  float Ln = tone(base);",
  "  float RM = sqrt((1.0 - Ln) / PI) * 1.05;",
  "  float RD = sqrt(clamp((uDarkCut - Ln) / uDarkCut, 0.0, 1.0) / PI) * 1.05;",
  "  float r = length(g - g0);",
  "  float aa = 0.8 / uPitch;",
  "  float mM = 1.0 - smoothstep(RM - aa, RM + aa, r);",
  "  float mD = 1.0 - smoothstep(RD - aa, RD + aa, r);",
  "  vec3 paper = vec3(230.0, 255.0, 246.0) / 255.0;",
  "  vec3 col = mix(mix(paper, uInkM, mM), uInkD, mD);",
  "  fragColor = vec4(col, 1.0);",
  "}"
].join("\n");

var hero = document.querySelector(".hero");
var canvas = hero ? hero.querySelector(".hero-gl") : null;
var q = new URLSearchParams(location.search);
var fadeMode = (q.get("fade") || "a").toLowerCase() === "b" ? "b" : "a";
var flags = {
  nogl: q.get("nogl") === "1",
  manual: q.get("manual") === "1",
  slow: q.get("slow") === "1",
  fade: fadeMode
};
var reduceQ = window.matchMedia("(prefers-reduced-motion: reduce)");
var reduced = reduceQ.matches;

var gl = null;
var linked = false;
var prog = null;
var skyProg = null;
var U = {};
var Su = {};
var status = "poster";
var gaveUp = false;
var frames = 0;
var reason = "boot";
var manual = flags.manual;
var looping = false;
var raf = 0;
var onScreen = true;
var dprCap = 2;
var dpr = 1;
var cssSize = { w: 1, h: 1 };
var fit = { w: 1, h: 1, sh: 1, offY: 0 };
var forceFull = true;
var meterN = 0;
var meterSum = 0;
var lastStamp = 0;
var lastStep = 0;
var held = 0;
var origin = 0;
var clockPaused = true;
var presence = 0;
var inside = false;
var activeTouch = null;
var mouse = { x: -1e4, y: -1e4 };
var smooth = { x: -1e4, y: -1e4 };
var lastProfile = null;
var shownT = 0;
var sawLive = false;
var lastFade = -1;

var api = {
  ready: false,
  reason: "boot",
  sawLive: false,
  status: function () { return status; },
  frames: function () { return frames; },
  gl: function () { return gl; },
  profile: function () { return lastProfile; },
  frame: frame,
  move: move,
  pixels: pixels,
  fade: fadeMode
};
window.HERO = api;

function setReason(next) {
  reason = next;
  api.reason = next;
}

function nowSec() {
  if (clockPaused) return held;
  return held + (performance.now() - origin) / 1000;
}

function pauseClock() {
  if (clockPaused) return;
  held = nowSec();
  clockPaused = true;
}

function resumeClock() {
  if (!clockPaused) return;
  origin = performance.now();
  clockPaused = false;
}

function finish(next) {
  status = next;
  api.ready = true;
  api.sawLive = sawLive;
}

function toPoster(why) {
  gaveUp = true;
  looping = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  pauseClock();
  setReason(why);
  if (hero) hero.classList.remove("is-live");
  finish("poster");
}

function compile(type, source) {
  var shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    setReason(gl.getShaderInfoLog(shader) || "shader");
    return null;
  }
  return shader;
}

function buildProgram() {
  var vs = compile(gl.VERTEX_SHADER, VS);
  var fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return false;
  var program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, "a");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    setReason(gl.getProgramInfoLog(program) || "link");
    return false;
  }
  gl.useProgram(program);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var names = [
    "tLand", "tLandL", "tSky", "tSkyL", "tMask", "tBayer",
    "uInkM", "uInkD", "uRes", "uOff", "uSize", "uMouse",
    "uPitch", "uPhase", "uSkyH", "uSolid", "uLo", "uHi", "uR", "uMix",
    "uFade0", "uFade1", "uFadeMode",
    "uGamma", "uToneS", "uDarkCut", "uRSat", "uRVib", "uBlackP", "uWhiteP"
  ];
  names.forEach(function (name) {
    U[name] = gl.getUniformLocation(program, name);
  });
  gl.uniform3f(U.uInkM, CFG.inkMid[0], CFG.inkMid[1], CFG.inkMid[2]);
  gl.uniform3f(U.uInkD, CFG.inkDark[0], CFG.inkDark[1], CFG.inkDark[2]);
  gl.uniform1f(U.uGamma, CFG.gamma);
  gl.uniform1f(U.uToneS, CFG.toneS);
  gl.uniform1f(U.uDarkCut, CFG.darkCut);
  gl.uniform1f(U.uRSat, CFG.revealSat);
  gl.uniform1f(U.uRVib, CFG.revealVib);
  gl.uniform1f(U.uBlackP, CFG.black);
  gl.uniform1f(U.uWhiteP, CFG.white);
  gl.uniform1f(U.uSkyH, CFG.skyH);
  gl.uniform1f(U.uSolid, CFG.solidSky);
  gl.uniform1f(U.uLo, CFG.lo);
  gl.uniform1f(U.uHi, CFG.hi);
  prog = program;
  var sfs = compile(gl.FRAGMENT_SHADER, SKY_FS);
  if (!sfs) return false;
  skyProg = gl.createProgram();
  gl.attachShader(skyProg, vs);
  gl.attachShader(skyProg, sfs);
  gl.bindAttribLocation(skyProg, 0, "a");
  gl.linkProgram(skyProg);
  if (!gl.getProgramParameter(skyProg, gl.LINK_STATUS)) {
    setReason(gl.getProgramInfoLog(skyProg) || "link");
    return false;
  }
  gl.useProgram(skyProg);
  ["tSkyL", "uInkM", "uInkD", "uRes", "uOff", "uSize", "uPitch", "uPhase", "uSkyH", "uLo", "uHi", "uGamma", "uToneS", "uDarkCut", "uBlackP", "uWhiteP"].forEach(function (name) {
    Su[name] = gl.getUniformLocation(skyProg, name);
  });
  gl.uniform1i(Su.tSkyL, 3);
  gl.uniform3f(Su.uInkM, CFG.inkMid[0], CFG.inkMid[1], CFG.inkMid[2]);
  gl.uniform3f(Su.uInkD, CFG.inkDark[0], CFG.inkDark[1], CFG.inkDark[2]);
  gl.uniform1f(Su.uGamma, CFG.gamma);
  gl.uniform1f(Su.uToneS, CFG.toneS);
  gl.uniform1f(Su.uDarkCut, CFG.darkCut);
  gl.uniform1f(Su.uBlackP, CFG.black);
  gl.uniform1f(Su.uWhiteP, CFG.white);
  gl.uniform1f(Su.uSkyH, CFG.skyH);
  gl.uniform1f(Su.uLo, CFG.lo);
  gl.uniform1f(Su.uHi, CFG.hi);
  gl.useProgram(prog);
  return true;
}

function uploadBayer() {
  var data = new Uint8Array(64 * 4);
  for (var i = 0; i < 64; i++) data[i * 4] = BAYER[i];
  gl.activeTexture(gl.TEXTURE5);
  var tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 8, 8, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U.tBayer, 5);
}

function resize() {
  var rect = hero.getBoundingClientRect();
  var cssW = Math.max(1, Math.round(rect.width));
  var cssH = Math.max(1, Math.round(rect.height));
  cssSize.w = cssW;
  cssSize.h = cssH;
  dpr = Math.min(window.devicePixelRatio || 1, dprCap);
  var w = Math.max(1, Math.round(cssW * dpr));
  var h = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    forceFull = true;
  }
  gl.viewport(0, 0, w, h);
  var scale = Math.max(w / CFG.sceneW, h / CFG.sceneH);
  var sw = CFG.sceneW * scale;
  var sh = CFG.sceneH * scale;
  fit.w = w;
  fit.h = h;
  fit.sh = sh;
  fit.offY = (h - sh) / 2;
  gl.uniform2f(U.uRes, w, h);
  gl.uniform2f(U.uSize, sw, sh);
  gl.uniform2f(U.uOff, (w - sw) / 2, (h - sh) / 2);
  gl.uniform1f(U.uPitch, CFG.pitch * dpr);
  gl.uniform1f(U.uR, CFG.radius * dpr);
  if (skyProg) {
    gl.useProgram(skyProg);
    gl.uniform2f(Su.uRes, w, h);
    gl.uniform2f(Su.uSize, sw, sh);
    gl.uniform2f(Su.uOff, (w - sw) / 2, (h - sh) / 2);
    gl.uniform1f(Su.uPitch, CFG.pitch * dpr);
    gl.useProgram(prog);
  }
}

function fadeLine() {
  var cue = hero.querySelector(".cue");
  var hr = hero.getBoundingClientRect();
  if (!cue || !hr.height) return canvas.height * 0.8;
  var cr = cue.getBoundingClientRect();
  var y0 = (cr.bottom - hr.top) * (canvas.height / hr.height);
  if (y0 < 1) y0 = 1;
  if (y0 > canvas.height - 1) y0 = canvas.height - 1;
  return y0;
}

function applyFade() {
  var y0 = fadeLine();
  gl.uniform1f(U.uFade0, y0);
  gl.uniform1f(U.uFade1, canvas.height);
  gl.uniform1f(U.uFadeMode, flags.fade === "b" ? 1 : 0);
  if (Math.abs(y0 - lastFade) > 0.5) {
    lastFade = y0;
    forceFull = true;
  }
}

function draw(t, partial) {
  shownT = t;
  gl.useProgram(prog);
  applyFade();
  if (forceFull) partial = false;
  var phase = t / CFG.pace;
  phase = phase - Math.floor(phase);
  var rect = canvas.getBoundingClientRect();
  var sx = rect.width ? canvas.width / rect.width : dpr;
  var sy = rect.height ? canvas.height / rect.height : dpr;
  gl.uniform1f(U.uPhase, phase);
  gl.uniform2f(U.uMouse, smooth.x * sx, smooth.y * sy);
  gl.uniform1f(U.uMix, presence * CFG.reveal);
  if (!partial) {
    gl.disable(gl.SCISSOR_TEST);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return;
  }
  var sky = Math.ceil(CFG.skyH * fit.sh + fit.offY) + 2;
  var solid = Math.floor(CFG.solidSky * fit.sh + fit.offY) - 1;
  if (sky > fit.h) sky = fit.h;
  if (solid < 1) solid = 1;
  if (solid > sky) solid = sky;
  gl.enable(gl.SCISSOR_TEST);
  gl.useProgram(skyProg);
  gl.uniform1f(Su.uPhase, phase);
  gl.scissor(0, fit.h - solid, fit.w, solid);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.useProgram(prog);
  var band = sky - solid;
  if (band > 0) {
    gl.scissor(0, fit.h - sky, fit.w, band);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

function sampleProfile() {
  var w = canvas.width;
  var h = canvas.height;
  if (!w || !h) return;
  var pix = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pix);
  var bandDev = Math.max(1, Math.round(12 * (h / cssSize.h)));
  var bands = [];
  var stride = w * 4;
  var y0 = 0;
  while (y0 < h) {
    var y1 = Math.min(h, y0 + bandDev);
    var sum = 0;
    var n = 0;
    var y = y0;
    while (y < y1) {
      var row = (h - 1 - y) * stride;
      var x = 0;
      while (x < w) {
        sum += pix[row + x * 4 + 3];
        n += 1;
        x += 1;
      }
      y += 1;
    }
    bands.push(sum / n / 255);
    y0 = y1;
  }
  var maxStep = 0;
  var i = 1;
  while (i < bands.length) {
    var delta = Math.abs(bands[i] - bands[i - 1]);
    if (delta > maxStep) maxStep = delta;
    i += 1;
  }
  lastProfile = {
    bands: bands,
    maxStep: maxStep,
    top: bands.length ? bands[0] : 0,
    bottom: bands.length ? bands[bands.length - 1] : 0
  };
}

function noteFrame(dt) {
  meterN += 1;
  meterSum += dt;
  if (meterN < 60) return;
  var mean = meterSum / meterN;
  meterN = 0;
  meterSum = 0;
  if (mean <= 24) return;
  if (dpr > 1) {
    dprCap = 1;
    resize();
    return;
  }
  toPoster("slow");
}

function loop(stamp) {
  if (!looping) return;
  if (flags.slow) {
    var end = performance.now() + 40;
    while (performance.now() < end) {}
  }
  if (lastStamp) noteFrame(stamp - lastStamp);
  lastStamp = stamp;
  if (!looping) return;
  var t = nowSec();
  var dt = Math.min(Math.max(t - lastStep, 0), 0.1);
  lastStep = t;
  var target = inside ? 1 : 0;
  var e = 1 - Math.exp(-dt * CFG.ease);
  presence += (target - presence) * (target > presence ? e : e * 0.6);
  var f = 1 - Math.exp(-dt * CFG.follow);
  smooth.x += (mouse.x - smooth.x) * f;
  smooth.y += (mouse.y - smooth.y) * f;
  var quiet = !inside && presence < 0.002;
  draw(t, quiet && !forceFull);
  if (quiet) forceFull = false;
  else forceFull = true;
  frames += 1;
  raf = requestAnimationFrame(loop);
}

function startLoop() {
  if (looping || gaveUp || manual || !linked) return;
  resumeClock();
  lastStep = nowSec();
  lastStamp = 0;
  looping = true;
  forceFull = true;
  status = "live";
  sawLive = true;
  api.sawLive = true;
  raf = requestAnimationFrame(loop);
}

function stopLoop() {
  looping = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  pauseClock();
  if (status === "live") status = "paused";
}

function syncRun() {
  if (!linked || manual || gaveUp) return;
  var hidden = document.hidden;
  var want = onScreen && !hidden && !reduceQ.matches;
  if (want) startLoop();
  else stopLoop();
}

function localPoint(ev) {
  var rect = hero.getBoundingClientRect();
  return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
}

function onCue(ev) {
  return ev.target.closest && ev.target.closest(".cue");
}

function onDown(ev) {
  if (ev.pointerType === "mouse") return;
  if (onCue(ev)) return;
  activeTouch = ev.pointerId;
  if (hero.setPointerCapture) hero.setPointerCapture(ev.pointerId);
  var p = localPoint(ev);
  mouse.x = p.x;
  mouse.y = p.y;
  inside = true;
}

function onMove(ev) {
  if (ev.pointerType === "touch") {
    if (activeTouch !== ev.pointerId) return;
    if (ev.cancelable) ev.preventDefault();
  }
  if (ev.pointerType !== "touch" && onCue(ev)) return;
  var p = localPoint(ev);
  mouse.x = p.x;
  mouse.y = p.y;
  inside = true;
}

function onUp(ev) {
  if (activeTouch !== ev.pointerId) return;
  activeTouch = null;
  inside = false;
}

function onLeave(ev) {
  if (ev.pointerType === "touch") return;
  inside = false;
}

function bindInput() {
  hero.addEventListener("pointerdown", onDown);
  hero.addEventListener("pointermove", onMove, { passive: false });
  hero.addEventListener("pointerup", onUp);
  hero.addEventListener("pointercancel", onUp);
  hero.addEventListener("pointerleave", onLeave);
}

function loadTextures(done) {
  var phone = window.matchMedia("(max-width: 700px)").matches;
  var suffix = phone ? "-phone" : "";
  var files = ["land", "landL", "sky", "skyL", "mask"];
  var slots = ["tLand", "tLandL", "tSky", "tSkyL", "tMask"];
  var left = files.length;
  var failed = false;
  files.forEach(function (name, unit) {
    var img = new Image();
    img.onload = function () {
      if (failed || !gl || gl.isContextLost()) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(U[slots[unit]], unit);
      left -= 1;
      if (left === 0) done(true);
    };
    img.onerror = function () {
      if (failed) return;
      failed = true;
      done(false);
    };
    img.src = "assets/hero/" + name + suffix + ".webp";
  });
}

function goLive() {
  linked = true;
  draw(0);
  if (manual) sampleProfile();
  hero.classList.add("is-live");
  held = 0;
  clockPaused = true;
  lastStep = 0;
  status = "paused";
  if (manual) {
    setReason("manual");
    finish("paused");
    return;
  }
  setReason("ok");
  syncRun();
  if (looping) status = "live";
  finish(status);
}

function frame(t) {
  if (!linked || !gl || gl.isContextLost()) return false;
  manual = true;
  looping = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  pauseClock();
  if (status !== "poster") status = "paused";
  smooth.x = mouse.x;
  smooth.y = mouse.y;
  presence = inside ? 1 : 0;
  draw(t);
  gl.finish();
  sampleProfile();
  return true;
}

function move(x, y, on) {
  mouse.x = x;
  mouse.y = y;
  inside = !!on;
  if (!on) {
    smooth.x = -1e4;
    smooth.y = -1e4;
  }
}

function pixels() {
  if (!linked || !gl || gl.isContextLost()) return null;
  var w = canvas.width;
  var h = canvas.height;
  var raw = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
  var stride = w * 4;
  var parts = [];
  var y = h - 1;
  while (y >= 0) {
    var start = y * stride;
    var i = 0;
    var row = "";
    while (i < stride) {
      var n = Math.min(8192, stride - i);
      var arr = new Array(n);
      var k = 0;
      while (k < n) {
        arr[k] = raw[start + i + k];
        k += 1;
      }
      row += String.fromCharCode.apply(null, arr);
      i += n;
    }
    parts.push(row);
    y -= 1;
  }
  return { w: w, h: h, b64: btoa(parts.join("")) };
}

function boot() {
  if (!hero || !canvas) return;
  hero.setAttribute("data-fade", flags.fade);
  if (reduced || flags.nogl) {
    toPoster(reduced ? "reduced" : "nogl");
    return;
  }
  gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "default"
  });
  if (!gl) {
    toPoster("nogl");
    return;
  }
  if (!buildProgram()) {
    toPoster(reason || "shader");
    return;
  }
  uploadBayer();
  resize();
  canvas.addEventListener("webglcontextlost", function (ev) {
    ev.preventDefault();
    linked = false;
    toPoster("context");
  });
  bindInput();
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      if (!linked || !gl || gl.isContextLost()) return;
      resize();
      if (status !== "live") draw(shownT);
    });
    ro.observe(hero);
  } else {
    window.addEventListener("resize", function () {
      if (linked && gl && !gl.isContextLost()) resize();
    });
  }
  window.addEventListener("resize", function () {
    var rect = hero.getBoundingClientRect();
    onScreen = rect.bottom > 0 && rect.top < window.innerHeight;
    syncRun();
  });
  document.addEventListener("visibilitychange", syncRun);
  reduceQ.addEventListener("change", function () {
    if (reduceQ.matches) toPoster("reduced");
  });
  var rect0 = hero.getBoundingClientRect();
  onScreen = rect0.bottom > 0 && rect0.top < window.innerHeight;
  var io = new IntersectionObserver(function (entries) {
    onScreen = entries[0].isIntersecting;
    syncRun();
  }, { threshold: 0 });
  io.observe(hero);
  loadTextures(function (ok) {
    if (!ok || !gl || gl.isContextLost()) {
      toPoster(gl && gl.isContextLost() ? "context" : "texture");
      return;
    }
    resize();
    goLive();
  });
}

boot();
