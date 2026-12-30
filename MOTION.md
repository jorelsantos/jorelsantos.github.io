# Portfolio motion

Read this file before changing motion. Tune values in `js/motion-settings.js`. Do not add effects without Jor-El's direction.

## Ground rules

- Content comes first. Keep the copy, three headline lines, tower clearance, focus rings, selection, links, and native scrolling.
- Hide decoration from screen readers and pointer events.
- Keep motion calm and brief. Ease both ways with `ease` (smoothstep). Support keyboard and touch. Never rely on animation for meaning.
- Honor `prefers-reduced-motion: reduce` immediately. Clear Reading Curve and Category Ink. Freeze the landscape at time zero. Keep controls usable.
- Share the `js/motion.js` clock at `fps` 30 with scroll updates on demand. Pause hidden tabs, skip offscreen layers, and stop below Work. Cache measurements. Avoid layout shifts.
- Use the site palette. Ground `#000000`, cards `#141414`, borders `#292929`, text `#F8F8F6`, muted `#8A8F98`, cobalt `#2E6BFF`, blue `#4A80FF`, light blue `#7FB0FF`, and gold `#F09C30`. Reserve aviation red `#E43C3C` for beacons.
- Do not add light sweeps, sheen, scan beams, radar, reticles, or HUD elements. The demo pointer stays off unless a capture script sets `window.__showDemoPointer`.

Keys below belong to `js/motion-settings.js`. Times are seconds. Plate units use the 1920 × 1080 drawing over the 3840 × 2160 image. Reference stills and the motion clip live in `proof/interactions/`.

Approved visitor interactions are Reading Curve and Category Ink. Isolate one effect with `?interaction=reading-curve` or `?interaction=category-ink`. Use `?interaction=off` to match the page with motion interactions disabled. Scrolling leaves the skyline stage untransformed.

## Reading Curve

Move over the headline, tap it, or Tab to View my work for a lift at the last word. In `readingCurve`, use line heights for `radiusX` 2.45, `radiusY` 0.77, and `lift` 0.091. Apply Gaussian falloff, signed tilt with `turn` 3.1 degrees, and light blue `tint`. Clear below `cutoff` 0.005. Use `follow` 0.14, `enter` 0.24, tap and key `hold` 0.75, and `exit` 0.55.

Never split letters or add tab stops. Check that the nearest word lifts, tints, and settles on exit. Select the entire heading. Reduced motion keeps plain, still text.

Compare `proof/interactions/chromium-desktop-1440x900-reading-curve.png`, `proof/interactions/chromium-mobile-390x844-reading-curve.png`, and `proof/interactions/chromium-desktop-1440x900-motion.mp4`.

## Category Ink

Hover, Tab to, arrow to, or tap a filter. Apply `categoryInk.colors` to Work and the filter wash. All uses text white, Products gold, Experiments blue, and Stories light blue. The highlighted Experiments label uses `#7FB0FF` at 7.22:1. Use `wash` 13% on the button and `lines` for three contours within 17 px below Work. Crossfade with `enter` 0.23, `exit` 0.35, and tap `hold` 1.25. Reduced motion skips previews.

Never filter on preview. Arrow keys move focus between tabs and leave the selected filter unchanged. Verify hover and focus do not change which cards are visible. Click, tap, or press Enter or Space and check that only matching cards remain in Featured and Additional Work.

Compare `proof/interactions/chromium-desktop-1440x900-category-ink.png`, `proof/interactions/chromium-mobile-390x844-category-ink.png`, and `proof/interactions/chromium-desktop-1440x900-motion.mp4`.

## Rolling Hills

While visible, ripple one field from the printed crest through Work. Open `ground.tight` 3.8 plate units to `gap` 13 CSS px over `open` 390 px. Preserve `crest` (24 rows), `swell`, `modulation`, `wave`, `roll`, `fineRipple`, and `accentRipple`. Every fifth field line uses `peak × gain` 0.30 × 0.85. Subtract `fineDrop` 0.055 elsewhere.

Keys, wheel, and swipes share `scroll` 0.045 parallax. Reduced motion freezes ripples and removes parallax. Check for a continuous crest, no mid-grid dimming, and black before Photography after at most `fade` 560 px.

Compare `proof/rolling-hills/chromium-desktop-1440x900-work-all.png` and `proof/rolling-hills/chromium-desktop-1440x900-work-motion.mp4`.

## Sky contours

While visible, drift left behind the rooftop clip. Use `sky.spacing` 5.5, `speed` 8.5 units per second, and `lift` ±3 over `period` 14. Preserve half-strength alpha in `fine` and `ridges`. Switch masks at `mobile` 820 px. Sky drift follows the motion clock alone. Reduced motion holds still.

Scroll and resize. No ink may cross buildings or jump at the repeat. Compare `proof/interactions/chromium-desktop-1440x900-reading-curve.png` and `proof/interactions/chromium-desktop-1440x900-motion.mp4`.

## Beacons

Pulse visible masts by building. In `beacons.buildings`, period and phase are 1.85 and 0.20 for Willis, 2.15 and 1.05 for Hancock, 1.95 and 1.55 for the east spire. Use `rise` 0.06, `peakEnd` 0.14, `decay` 4, and `cutoff` 0.04.

Never trigger flashes by touch or key. Reduced motion freezes the lights. Verify each pair blinks together and stays pinned. Compare `proof/interactions/chromium-desktop-1440x900-reading-curve.png` and `proof/interactions/chromium-desktop-1440x900-motion.mp4`.

## Changing motion

1. Get Jor-El's direction before adding effects. Keep tuning in `js/motion-settings.js`. Update this guide and the tests together.
2. Test the default combination and `?interaction=` with `off`, `reading-curve`, and `category-ink`. Repeat on mobile and with reduced motion.
3. Drive real input in Playwright. Wheel, keys, swipe or tap, hover, and Tab must match visitor use. Demo hooks are for capture only.
4. For a frozen capture, scroll to `__demoScroll(name)`. Set `__showDemoPointer` only while recording. Call `__demoInput(name, t)` then `__renderFrame(t)`. Use null input time for neutral frames and `__resumeLive()` to return control.
5. Run `npx playwright test tests/interactions.spec.js tests/design-review.spec.js` and `npx html-validate index.html`. Recapture stills with `node tools/capture-interactions.mjs` after serving the site on port 4173.
