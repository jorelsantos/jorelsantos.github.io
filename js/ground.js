(() => {
  'use strict';

  // Distances are CSS pixels. Brightness B is baked in: no mid-page drop.
  const design = { gap: 13, open: 390, every: 5, peak: .30, scroll: .045, fade: 560 };
  const { sin, cos, min, max } = Math;
  function ease(x) {
    x = min(1, max(0, x));
    return x * x * (3 - 2 * x);
  }

  window.createGround = (ctx, crest, ridge) => {
    const canvas = ctx.canvas;
    const margin = 240;
    let width, height, viewport, band, origin, scale, left, unit, step;
    let labelMask, labelX, labelY, labelW, labelH, endMask, fadeStart, firstY;
    let rows, crestInk, crestAccent, time, shift;

    crest.style.visibility = 'hidden';
    canvas.style.maskImage = 'none';
    canvas.style.bottom = 'auto';
    canvas.style.height = '';
    canvas.style.transform = '';

    function resize(area, label, plateScale, plateLeft, view, dpr) {
      width = area.width;
      height = area.height;
      viewport = view;
      scale = plateScale;
      left = plateLeft;
      unit = min(1, max(.64, width / 960));
      step = 6 * unit;
      firstY = -Math.ceil(134 * scale);
      band = min(Math.floor(height - firstY), viewport + margin * 2);
      origin = null;
      canvas.style.height = band + 'px';
      canvas.width = Math.round(width * min(dpr, 2));
      canvas.height = Math.round(band * min(dpr, 2));
      ctx.scale(canvas.width / width, canvas.height / band);
      ctx.lineJoin = 'round';

      labelX = label.left - area.left + label.width / 2;
      labelY = label.top - area.top + label.height / 2;
      labelW = label.width * .85;
      labelH = label.height * 2.4;
      labelMask = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      labelMask.addColorStop(.65, '#000c');
      labelMask.addColorStop(1, '#0000');
      crestInk = ctx.createLinearGradient(0, -65 * scale, 0, 0);
      crestInk.addColorStop(0, '#4A80FF');
      crestInk.addColorStop(1, '#2E6BFF');
      crestAccent = ctx.createLinearGradient(0, -65 * scale, 0, 0);
      crestAccent.addColorStop(0, '#7FB0FF');
      crestAccent.addColorStop(1, '#4A80FF');

      fadeStart = height - min(design.fade, height * .46);
      endMask = ctx.createLinearGradient(0, fadeStart, 0, height - 48);
      endMask.addColorStop(0, '#0000');
      endMask.addColorStop(.28, '#0003');
      endMask.addColorStop(.76, '#000d');
      endMask.addColorStop(1, '#000');

      rows = [];
      const tight = 3.8 * scale;
      for (let y = -90 * scale; y < height + 250;) {
        rows.push(y);
        y += tight + (design.gap - tight) * ease(y / design.open);
      }
    }

    function relief(x, y, index) {
      const u = x / unit, v = y / unit, t = time;
      const ripple = index ? .65 * sin(.017*u + .011*v - .21*t)
        : 1.05 * sin(.023*u - .013*v + .57*t);
      return 25 * sin(.013*u + .006*v + .54*sin(.33*t + .005*u))
        + 13 * sin(.022*u - .009*v - .31*t) + 5 * cos(.039*u + .013*v + .42*t) + ripple;
    }

    function point(path, x, y, index, start) {
      const amount = ease((y + 14) / 215 / unit);
      const dy = relief(x, y, index) * unit;
      const z = y + amount * dy + shift * ease(y / 490);
      if (start) path.moveTo(x, z);
      else path.lineTo(x, z);
    }

    function stroke(path, index) {
      ctx.globalAlpha = design.peak * 1.15 - (index ? 0 : .055);
      ctx.lineWidth = index ? 1.05 : .8;
      ctx.strokeStyle = index ? '#4A80FF' : '#2E6BFF';
      ctx.stroke(path);
    }

    function contour(i, y, path) {
      const summit = i < 24;
      const index = summit ? i % 4 === 0 : i % design.every === 0;
      const mix = ease(y / (175 * unit));
      const phase = summit ? i : 23 + 6 * (1 - Math.exp((23 - i) / 6));
      const dx = summit ? 4 * scale : step;
      const extra = 16;
      const start = summit ? (Math.floor(left / 4) * 4 - left) * scale : -extra;
      if (summit) ctx.beginPath();
      for (let sample = start; ;) {
        let x = sample, z = y;
        if (mix < 1) {
          const px = left + x / scale;
          const k = min(ridge.length - 2, max(0, Math.floor(px / 4)));
          const base = ridge[k] + (ridge[k+1] - ridge[k]) * min(1, max(0, px / 4 - k));
          z += scale * (1 - mix) * (base - 990
            + (2.2 + phase * .19) * sin(px * .021 - time * .55 + phase * .19)
            + 1.65 * sin(px * .043 + time * .38 + phase * .32)
            + .85 * cos(px * .072 - time * .23));
        }
        if (summit) {
          if (sample === start) ctx.moveTo(x, z);
          else ctx.lineTo(x, z);
        } else {
          point(path, x, z, index, sample === start);
        }
        if (sample >= width + (summit ? 4 * scale : extra)) break;
        sample += dx;
      }
      if (summit) {
        const fall = (1 - i / 24) ** 1.65;
        const floor = design.peak * 1.15 - (index ? 0 : .055);
        ctx.globalAlpha = floor + (.78 - floor) * fall;
        ctx.lineWidth = (index ? 1.35 : .85) * scale * (1-i/24) + (index ? 1.05 : .8) * i/24;
        ctx.strokeStyle = index ? crestAccent : crestInk;
        ctx.stroke();
      }
    }

    function draw(seconds, scroll, still) {
      if (scroll > height || scroll + viewport < firstY) return;
      const top = min(Math.floor(height - band), max(firstY, Math.floor(scroll) - margin));
      if (top !== origin) {
        origin = top;
        canvas.style.transform = 'translateY(' + origin + 'px)';
      }
      time = still ? 0 : seconds;
      shift = still ? 0 : (scroll + 250) * design.scroll;
      ctx.clearRect(0, 0, width, band);
      ctx.save();
      ctx.translate(0, -top);
      const fine = new Path2D();
      const index = new Path2D();
      for (let i = 0; i < rows.length; i++) {
        const y = rows[i];
        const projected = y + shift * ease(y / 490);
        if (projected < top - 145) continue;
        if (projected > top + band + 145) break;
        contour(i, y, i % design.every === 0 ? index : fine);
      }
      stroke(fine, false);
      stroke(index, true);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'destination-out';
      if (top < 60) {
        ctx.save();
        ctx.translate(labelX, labelY);
        ctx.scale(labelW, labelH);
        ctx.fillStyle = labelMask;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
      if (top + band > fadeStart) {
        ctx.fillStyle = endMask;
        ctx.fillRect(0, fadeStart, width, height - fadeStart);
      }
      ctx.restore();
    }
    return { resize, draw };
  };
})();
