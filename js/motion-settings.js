// Time in seconds. The sky and ridge use the 1920 × 1080 plate coordinate system.
window.motionSettings = {
  fps: 30,
  mobile: 820,
  plate: { width: 1920, height: 1080, sample: 4 },
  ease(value) {
    const x = Math.max(0, Math.min(1, value));
    return x * x * (3 - 2 * x);
  },
  parkView: {
    travel: .46, zoom: .105, originX: .5, skyDrift: 27
  },
  readingCurve: {
    radiusX: 2.45, radiusY: .77, lift: .091, turn: 3.1, cutoff: .005,
    tint: 'var(--light)', follow: .14, enter: .24, exit: .55, hold: .75
  },
  categoryInk: {
    colors: { all: 'var(--text)', products: 'var(--gold)', experiments: 'var(--blue)', stories: 'var(--light)' },
    wash: .13, enter: .23, exit: .35, hold: 1.25,
    lines: {
      count: 3, height: 17, viewWidth: 140, viewHeight: 18, opacityStep: .27,
      summit: 35, step: 21, baseline: 8, gap: 3.6, dip: 2, bend: 8, rise: 11, taper: 1, end: 3
    }
  },
  // Absolute cue times make seeking independent of the order of captured frames.
  demo: {
    duration: 5, workTop: .28,
    pointer: { size: 8, ring: 1, fill: 'var(--text)', stroke: 'var(--ground)', layer: 10 },
    park: { distance: .29, limit: .3, start: .25, turn: 2.7, travel: 2, x: .79, y: .27, sway: .07 },
    reading: {
      enter: .46, exit: .54,
      stops: [[0, 0], [1.08, 2], [1.67, 3], [2.7, 6], [3.88, 7], [4.75, 8]]
    },
    category: {
      stops: [[0, 0], [.67, 1], [1.5, 1], [2.17, 2], [2.96, 2], [3.63, 3], [4.33, 3], [5, 2]],
      previews: [[1, .33, 1.83], [2, 1.83, 3.29], [3, 3.29, 4.67]],
      enter: .27, exit: .23
    }
  },
  ground: {
    ridgeInset: 90, tight: 3.8, gap: 13, open: 390, every: 5,
    peak: .30, gain: 1.15, fineDrop: .055, ink: '#2E6BFF', accent: '#4A80FF', light: '#7FB0FF',
    fineWidth: .8, accentWidth: 1.05, scroll: .045, scrollStart: 250, scrollRamp: 490,
    fade: 560, fadeLimit: .46, fadeEnd: 48, minUnit: .64, fullWidth: 960,
    fadeStops: [[0, '#0000'], [.28, '#0003'], [.76, '#000d'], [1, '#000']],
    label: { width: .85, height: 2.4, stops: [[.65, '#000c'], [1, '#0000']] },
    reliefStart: 14, reliefRamp: 215,
    // [amplitude, horizontal frequency, vertical frequency, speed]
    swell: [25, .013, .006], modulation: [.54, .33, .005],
    wave: [13, .022, -.009, -.31], roll: [5, .039, .013, .42],
    fineRipple: [1.05, .023, -.013, .57], accentRipple: [.65, .017, .011, -.21],
    crest: {
      rows: 24, every: 4, blend: 175, tail: 6, fall: 1.65, alpha: .78,
      accentWidth: 1.35, fineWidth: .85, gradient: 65,
      first: [2.2, .021, -.55, .19], growth: .19,
      second: [1.65, .043, .38, .32], third: [.85, .072, -.23]
    }
  },
  sky: {
    anchor: .4, band: '72%', spacing: 5.5, speed: 8.5, lift: 3, period: 14,
    swell: .85, every: 5, phase: .65, minWidth: .75, weight: .65, ridgeWeight: 1.35,
    waves: [[42, 2, .068], [23, 4, -.095], [12, 7, .11], [4, 12, -.13]],
    // Half-strength ink is already in the alpha bytes.
    stops: [195, 380, 760, 885],
    fine: ['#2E6BFF00', '#2E6BFF2D', '#4A80FF3C', '#2E6BFF14'],
    ridges: ['#2E6BFF00', '#4A80FF34', '#7FB0FF44', '#2E6BFF14'],
    phoneMask: 'linear-gradient(transparent 8%, black 23.333%)',
    mask: 'radial-gradient(ellipse 49% 72% at top left, transparent 45%, black 80%)'
  },
  beacons: {
    rise: .06, peakEnd: .14, decay: 4, cutoff: .04,
    shadeInner: 1.7, shadeOuter: 6, shadeAlpha: .86, shade: '#000',
    radius: 10, spread: 16, glowAlpha: .95,
    glow: [[0, '#FF3B3B'], [.16, '#FF3B3BC0'], [.45, '#E43C3C48'], [1, '#E43C3C00']],
    core: '#FFF6F2', coreRadius: 1.6, coreGrowth: .9,
    threshold: .75, arm: 6, glintAlpha: .35, glintWidth: .8,
    buildings: [
      { // Willis Tower
        period: 1.85, phase: .20,
        masts: [{ x: 754.88, y: 351.48, glint: true }, { x: 780.72, y: 345.13, glint: true }]
      },
      { // Hancock / 875 N Michigan
        period: 2.15, phase: 1.05,
        masts: [{ x: 1090.23, y: 550.44, glint: true }, { x: 1102.66, y: 536.15, glint: true }]
      },
      { period: 1.95, phase: 1.55, masts: [{ x: 1298.67, y: 651.70 }] }
    ]
  }
};
