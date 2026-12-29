(() => {
  'use strict';

  const { parkView: park, readingCurve: curve, categoryInk: ink, demo, ground, ease } = window.motionSettings;
  const mode = new URLSearchParams(location.search).get('interaction');
  const enabled = name => mode === null || mode === name;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = document.querySelector('.stage');
  const work = document.querySelector('#work');
  const heading = document.querySelector('h1');
  const title = document.querySelector('#work-title');
  const tabs = Array.from(document.querySelectorAll('[data-filter]'));
  const mix = (a, b, f) => a + (b - a) * f;
  const between = (a, b, f) => ({ x: mix(a.x, b.x, f), y: mix(a.y, b.y, f) });
  const tint = (color, power, base) => power === 1 ? color :
    `color-mix(in srgb, ${color} ${power * 100}%, ${base})`;
  let clock = 0, script, dot;
  const live = () => !script && !reduced.matches && !document.hidden;

  // Measure before scaling. The photograph, roof clip and lights stay in
  // the same coordinate system. Only the contour paths get extra drift.
  function parkView(scroll, active) {
    if (!enabled('park-view')) return 0;
    const progress = active ? ease(scroll / (innerHeight * park.travel)) : 0;
    const zoom = 1 + park.zoom * progress;
    const transform = progress ? `scale(${zoom})` : '';
    if (stage.style.transform !== transform) stage.style.transform = transform;
    return park.skyDrift * progress;
  }

  // Preserve the original text, spaces and hard breaks, including for selection.
  function wrapWords(parent) {
    const words = [];
    parent.style.position = 'relative';
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      node.replaceWith(...node.data.split(/(\s+)/).map(text => {
        if (!text.trim()) return text;
        const span = document.createElement('span');
        span.style.display = 'inline-block';
        span.textContent = text;
        words.push(span);
        return span;
      }));
    }
    return words;
  }

  const words = enabled('reading-curve') ? wrapWords(heading) : [];
  let centers, size, headingBox, from, target, moved, entered, left, lastPoint;
  let startPower = 0, holdPending = false;
  function pointAt(t) {
    if (!target) return null;
    const rise = mix(startPower, 1, ease((t - entered) / curve.enter));
    const power = rise * (1 - ease((t - left) / curve.exit));
    return { ...between(from, target, ease((t - moved) / curve.follow)), power };
  }
  function follow(point, brief) {
    if (!live()) return;
    const current = pointAt(clock);
    if (!current || clock >= left) {
      startPower = current?.power || 0;
      entered = clock;
    }
    from = current?.power ? current : point;
    target = point;
    moved = clock;
    holdPending = brief;
    left = Infinity;
  }
  function release() {
    holdPending = false;
    if (target && clock < left) {
      startPower = pointAt(clock).power;
      entered = Infinity;
      left = clock;
    }
  }
  if (words.length) {
    function track(e) {
      if (e.isPrimary) follow({ x: e.clientX, y: e.clientY + scrollY }, e.pointerType === 'touch');
    }
    heading.addEventListener('pointermove', track, { passive: true });
    heading.addEventListener('pointerdown', track, { passive: true });
    heading.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'touch') release();
    });
    heading.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    // Use the existing link in the reading order. Headings stay out of the tab order.
    document.querySelector('.intro .pill').addEventListener('focus', e => {
      if (e.target.matches(':focus-visible')) follow(centers.at(-1), true);
    });
  }

  function readingCurve(p) {
    if (!p?.power) p = null;
    if (p === lastPoint || (p && p.x === lastPoint?.x && p.y === lastPoint.y && p.power === lastPoint.power)) return;
    lastPoint = p;
    words.forEach((word, i) => {
      const dx = p ? (centers[i].x - p.x) / (size * curve.radiusX) : 0;
      const dy = p ? (centers[i].y - p.y) / (size * curve.radiusY) : 0;
      const f = p ? p.power * Math.exp(-dx * dx - dy * dy) : 0;
      word.style.transform = f < curve.cutoff ? '' :
        `translateY(${-curve.lift * size * f}px) rotate(${curve.turn * dx * f}deg)`;
      word.style.color = f < curve.cutoff ? '' : tint(curve.tint, f, 'var(--text)');
    });
  }

  // Each preview keeps its own fade, so crossing a gap or reversing direction
  // mid-transition never drops the heading or a button back to its base color.
  let workWord, lines, inkBox, inkActive, hovered, focused, tapped, until;
  const previews = [];
  if (enabled('category-ink')) {
    workWord = wrapWords(title).at(-1);
    workWord.style.position = 'relative';
    const cfg = ink.lines;
    lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    lines.setAttribute('aria-hidden', 'true');
    lines.setAttribute('viewBox', `0 0 ${cfg.viewWidth} ${cfg.viewHeight}`);
    lines.setAttribute('preserveAspectRatio', 'none');
    lines.style.cssText = `position:absolute;top:100%;left:0;width:100%;height:${cfg.height}px;pointer-events:none;opacity:0`;
    for (let i = 0; i < cfg.count; i++) {
      const line = document.createElementNS(lines.namespaceURI, 'path');
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke', 'currentColor');
      line.setAttribute('opacity', 1 - i * cfg.opacityStep);
      lines.append(line);
    }
    workWord.append(lines);
    tabs.forEach((button, i) => {
      previews.push({ color: ink.colors[button.dataset.filter], value: 0, start: 0, goal: 0, since: 0 });
      button.addEventListener('pointerenter', e => {
        if (live() && e.pointerType !== 'touch') {
          hovered = i;
          tapped = null;
          paintInk();
        }
      });
      button.addEventListener('pointerdown', e => {
        if (!live()) return;
        if (e.pointerType === 'touch') {
          tapped = i;
          until = clock + ink.hold;
          hovered = focused = null;
        } else hovered = i;
        paintInk();
      }, { passive: true });
      button.addEventListener('pointerleave', () => {
        if (hovered === i) hovered = null;
        paintInk();
      });
      button.addEventListener('focus', () => {
        if (live() && button.matches(':focus-visible') && !(tapped === i && clock < until)) {
          focused = i;
          hovered = tapped = null;
          paintInk();
        }
      });
      button.addEventListener('blur', () => {
        if (focused === i) focused = null;
        paintInk();
      });
    });
  }

  function previewPower(state, goal) {
    if (goal !== state.goal) {
      state.start = state.value;
      state.since = clock;
      state.goal = goal;
    }
    const duration = goal ? ink.enter : ink.exit;
    const elapsed = clock - state.since;
    const step = elapsed > 0 || goal === state.start ? elapsed : 1 / 60;
    state.value = mix(state.start, goal, ease(step / duration));
    return state.value;
  }
  function paintInk() {
    if (workWord && inkBox && !reduced.matches) categoryInk(null, visible(inkBox));
  }

  function categoryInk(p, active) {
    const index = clock < until && tapped != null ? tapped : hovered ?? focused;
    if (!inkActive && (!active || (script ? !p?.power : index == null))) return;
    if (active && !script && inkActive && index != null &&
        previews.every((state, i) => state.value === Number(i === index) && state.goal === state.value)) return;
    let sum = 0, category = 0, color;
    previews.forEach((state, i) => {
      if (!active) state.start = state.goal = state.value = 0;
      const power = !active ? 0 : script ? (i === p?.index ? p.power : 0)
        : previewPower(state, Number(i === index));
      const button = tabs[i];
      const base = button.matches('[aria-selected="true"]') ? 'var(--text)' : 'var(--muted)';
      button.style.color = power ? tint(state.color, power, base) : '';
      button.style.backgroundColor = power ? tint(state.color, ink.wash * power, 'var(--card)') : '';
      if (!power) return;
      sum += power;
      category = mix(category, i, power / sum);
      color = color ? tint(state.color, power / sum, color) : state.color;
    });
    const opacity = Math.min(1, sum);
    inkActive = opacity > 0 || (active && !script && index != null);
    workWord.style.color = opacity ? tint(color, opacity, 'var(--text)') : '';
    lines.style.opacity = opacity;
    if (!opacity) return;
    const cfg = ink.lines;
    const x = cfg.summit + category * cfg.step;
    Array.from(lines.children).forEach((line, i) => {
      const y = cfg.baseline + cfg.gap * i;
      line.setAttribute('d', `M0 ${y} C${x} ${y + cfg.dip} ${x - cfg.bend} ${y - cfg.rise + i * cfg.taper} ${cfg.viewWidth} ${y - cfg.end}`);
    });
  }

  function path(t, stops, points) {
    for (let i = 1; i < stops.length; i++) {
      const [start, a] = stops[i - 1], [end, b] = stops[i];
      if (t <= end) return between(points[a], points[b], ease((t - start) / (end - start)));
    }
    return points[stops.at(-1)[1]];
  }

  window.__showDemoPointer = false;
  window.__demoScroll = name => name === 'category-ink'
    ? Math.max(0, Math.round(work.getBoundingClientRect().top + scrollY - innerHeight * demo.workTop)) : 0;
  window.__demoInput = (name, t) => {
    script = { name, t };
    if (name !== 'park-view' || t == null || reduced.matches || !enabled(name)) return;
    const cfg = demo.park;
    const distance = Math.min(innerHeight * cfg.distance, work.offsetTop * cfg.limit);
    const progress = ease((t - cfg.start) / cfg.travel) - ease((t - cfg.turn) / cfg.travel);
    window.scrollTo({ top: Math.round(distance * progress), behavior: 'instant' });
  };

  function gesture({ name, t }) {
    if (t == null || !enabled(name)) return null;
    if (name === 'park-view') {
      const { x, y, sway } = demo.park;
      return { x: innerWidth * x, y: scrollY + innerHeight * (y + sway * Math.sin(t * Math.PI * 2 / demo.duration)) };
    }
    if (name === 'reading-curve') {
      const { stops, enter, exit } = demo.reading;
      return { ...path(t, stops, centers), power: ease(t / enter) * ease((demo.duration - t) / exit) };
    }
    if (name === 'category-ink') {
      const { stops, previews, enter, exit } = demo.category;
      const points = tabs.map(button => {
        const box = button.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: scrollY + box.top + box.height / 2 };
      });
      const p = path(t, stops, points);
      for (const [index, start, end] of previews) {
        if (t >= start && t < end) return { ...p, index, power: ease((t - start) / enter) * ease((end - t) / exit) };
      }
      return p;
    }
  }

  function pointer(p) {
    if (!p || !window.__showDemoPointer) {
      dot?.remove();
      dot = null;
      return;
    }
    if (!dot) {
      const { size, ring, stroke, fill, layer } = demo.pointer;
      dot = document.createElement('div');
      dot.setAttribute('aria-hidden', 'true');
      dot.style.cssText = `position:fixed;left:0;top:0;width:${size}px;height:${size}px;border-radius:50%;
        background:${fill};box-shadow:0 0 0 ${ring}px ${stroke};pointer-events:none;z-index:${layer}`;
      document.body.append(dot);
    }
    dot.style.transform = `translate(${p.x}px,${p.y - scrollY}px) translate(-50%,-50%)`;
  }

  function visible(box) {
    return scrollY < box.bottom && scrollY + innerHeight > box.top;
  }
  window.__interaction = {
    beforeResize() {
      if (enabled('park-view')) stage.style.transform = '';
    },
    resize(scale) {
      if (enabled('park-view')) {
        stage.style.transformOrigin = `${park.originX * 100}% calc(100% - ${ground.ridgeInset * scale}px)`;
      }
      if (words.length) {
        lastPoint = undefined;
        const box = heading.getBoundingClientRect();
        headingBox = { top: box.top + scrollY, bottom: box.bottom + scrollY };
        size = words[0].offsetHeight;
        centers = words.map(w => ({
          x: box.left + w.offsetLeft + w.offsetWidth / 2,
          y: headingBox.top + w.offsetTop + w.offsetHeight / 2
        }));
      }
      if (workWord) {
        inkBox = { top: title.getBoundingClientRect().top + scrollY,
          bottom: tabs.at(-1).getBoundingClientRect().bottom + scrollY };
      }
    },
    resume() {
      script = target = tapped = hovered = focused = null;
      holdPending = false;
      until = 0;
      for (const state of previews) state.value = state.goal = state.start = 0;
    },
    frame(seconds, heroVisible) {
      clock = seconds;
      const active = name => !reduced.matches && (!script || (script.name === name && script.t != null));
      const p = script && !reduced.matches ? gesture(script) : null;
      if (script || dot) pointer(p);
      if (words.length) {
        const on = active('reading-curve') && visible(headingBox);
        if (holdPending && target && on) {
          left = clock + curve.hold;
          holdPending = false;
        }
        if (!on || clock >= left + curve.exit) target = null;
        readingCurve(on ? (script ? p : pointAt(clock)) : null);
      }
      if (workWord) categoryInk(p, active('category-ink') && visible(inkBox));
      return heroVisible || reduced.matches ? parkView(scrollY, active('park-view')) : 0;
    }
  };
})();
