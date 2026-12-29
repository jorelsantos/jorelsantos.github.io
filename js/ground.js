(() => {
  'use strict';

  const { ground: design, plate, ease } = window.motionSettings;
  const { crest: summitStyle, swell, modulation, roll } = design;
  const { sin, cos, min, max } = Math;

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
      unit = min(1, max(design.minUnit, width / design.fullWidth));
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
      labelW = label.width * design.label.width;
      labelH = label.height * design.label.height;
      labelMask = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [stop, color] of design.label.stops) labelMask.addColorStop(stop, color);
      crestInk = ctx.createLinearGradient(0, -summitStyle.gradient * scale, 0, 0);
      crestInk.addColorStop(0, design.accent);
      crestInk.addColorStop(1, design.ink);
      crestAccent = ctx.createLinearGradient(0, -summitStyle.gradient * scale, 0, 0);
      crestAccent.addColorStop(0, design.light);
      crestAccent.addColorStop(1, design.accent);

      fadeStart = height - min(design.fade, height * design.fadeLimit);
      endMask = ctx.createLinearGradient(0, fadeStart, 0, height - design.fadeEnd);
      for (const [stop, color] of design.fadeStops) endMask.addColorStop(stop, color);

      rows = [];
      const tight = design.tight * scale;
      for (let y = -design.ridgeInset * scale; y < height + 250;) {
        rows.push(y);
        y += tight + (design.gap - tight) * ease(y / design.open);
      }
    }

    function wave([amplitude, xRate, yRate, speed], u, v) {
      return amplitude * sin(xRate * u + yRate * v + speed * time);
    }

    function relief(x, y, index) {
      const u = x / unit, v = y / unit;
      const ripple = wave(index ? design.accentRipple : design.fineRipple, u, v);
      const bend = modulation[0] * sin(modulation[1] * time + modulation[2] * u);
      return swell[0] * sin(swell[1] * u + swell[2] * v + bend)
        + wave(design.wave, u, v) + roll[0] * cos(roll[1] * u + roll[2] * v + roll[3] * time) + ripple;
    }

    function point(path, x, y, index, start) {
      const amount = ease((y + design.reliefStart) / design.reliefRamp / unit);
      const dy = relief(x, y, index) * unit;
      const z = y + amount * dy + shift * ease(y / design.scrollRamp);
      if (start) path.moveTo(x, z);
      else path.lineTo(x, z);
    }

    function stroke(path, index) {
      ctx.globalAlpha = design.peak * design.gain - (index ? 0 : design.fineDrop);
      ctx.lineWidth = index ? design.accentWidth : design.fineWidth;
      ctx.strokeStyle = index ? design.accent : design.ink;
      ctx.stroke(path);
    }

    function contour(i, y, path) {
      const { rows, every, blend, tail, first, second, third, growth } = summitStyle;
      const summit = i < rows;
      const index = summit ? i % every === 0 : i % design.every === 0;
      const mix = ease(y / (blend * unit));
      const phase = summit ? i : rows - 1 + tail * (1 - Math.exp((rows - 1 - i) / tail));
      const dx = summit ? plate.sample * scale : step;
      const extra = 16;
      const start = summit ? (Math.floor(left / plate.sample) * plate.sample - left) * scale : -extra;
      if (summit) ctx.beginPath();
      for (let sample = start; ;) {
        let x = sample, z = y;
        if (mix < 1) {
          const px = left + x / scale;
          const k = min(ridge.length - 2, max(0, Math.floor(px / plate.sample)));
          const base = ridge[k] + (ridge[k+1] - ridge[k]) * min(1, max(0, px / plate.sample - k));
          z += scale * (1 - mix) * (base - (plate.height - design.ridgeInset)
            + (first[0] + phase * growth) * sin(px * first[1] + time * first[2] + phase * first[3])
            + second[0] * sin(px * second[1] + time * second[2] + phase * second[3])
            + third[0] * cos(px * third[1] + time * third[2]));
        }
        if (summit) {
          if (sample === start) ctx.moveTo(x, z);
          else ctx.lineTo(x, z);
        } else {
          point(path, x, z, index, sample === start);
        }
        if (sample >= width + (summit ? plate.sample * scale : extra)) break;
        sample += dx;
      }
      if (summit) {
        const fall = (1 - i / rows) ** summitStyle.fall;
        const floor = design.peak * design.gain - (index ? 0 : design.fineDrop);
        ctx.globalAlpha = floor + (summitStyle.alpha - floor) * fall;
        ctx.lineWidth = (index ? summitStyle.accentWidth : summitStyle.fineWidth) * scale * (1 - i / rows)
          + (index ? design.accentWidth : design.fineWidth) * i / rows;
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
      shift = still ? 0 : (scroll + design.scrollStart) * design.scroll;
      ctx.clearRect(0, 0, width, band);
      ctx.save();
      ctx.translate(0, -top);
      const fine = new Path2D();
      const index = new Path2D();
      for (let i = 0; i < rows.length; i++) {
        const y = rows[i];
        const projected = y + shift * ease(y / design.scrollRamp);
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
