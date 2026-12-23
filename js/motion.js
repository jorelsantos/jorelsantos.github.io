(() => {
  'use strict';

  const hero = document.querySelector('#hero');
  const stage = document.querySelector('.stage');
  const work = document.querySelector('#work');
  const sky = document.querySelector('#sky').getContext('2d');
  const crest = document.querySelector('#crest').getContext('2d');
  const map = document.querySelector('#topography').getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2;
  // Overlay paths, beacons, and the cover crop stay in the 1920 plate space.
  // The displayed bitmap is the 3840x2160 v17 plate of the same composition.
  const IMG_W = 1920, IMG_H = 1080;
  const PLATE_W = 3840, PLATE_H = 2160;

  // Ground A is locked. Ground B is a rejected option.
  const ground = 'a';
  // Include the park lights and the full feathered edge of the mist.
  crest.canvas.style.height = '18%';

  // From 15% to 87% of the plate (y=162..940), clear of the hill.
  sky.canvas.style.height = '72%';

  // Each building emits one pulse across all its masts, in plate coordinates.
  const buildings = [
    {
      // Willis Tower
      period: 1.85, phase: .20,
      masts: [{ x: 754.88, y: 351.48, glint: true }, { x: 780.72, y: 345.13, glint: true }]
    },
    {
      // Hancock / 875 N Michigan
      period: 2.15, phase: 1.05,
      masts: [{ x: 1090.23, y: 550.44, glint: true }, { x: 1102.66, y: 536.15, glint: true }]
    },
    {
      // East spire
      period: 1.95, phase: 1.55,
      masts: [{ x: 1298.67, y: 651.70 }]
    }
  ];

  // First ink in each v16 column, padded two pixels up and to either side.
  const openSky = new Path2D(`
    M0 0 V788 H4 V787 H13 V770 H14 V766 H15 V765 H19 V764 H25 V721 H26 V702 H27 V694
    H29 V693 H37 V692 H52 V693 H53 V697 H54 V713 H55 V727 H56 V772 H60 V773 H75 V774
    H83 V763 H84 V762 H85 V761 H87 V760 H90 V759 H106 V760 H107 V781 H109 V777 H110 V776
    H111 V775 H116 V774 H120 V764 H121 V763 H124 V762 H129 V761 H155 V762 H161 V763 H165 V764
    H166 V790 H169 V791 H180 V821 H183 V820 H184 V812 H187 V811 H188 V810 H191 V808 H197 V806
    H203 V809 H204 V810 H207 V813 H208 V818 H210 V807 H212 V804 H213 V803 H215 V802 H218 V800
    H219 V799 H229 V798 H236 V799 H241 V800 H243 V801 H245 V829 H251 V815 H253 V809 H254 V808
    H255 V807 H261 V806 H265 V802 H269 V801 H273 V799 H279 V800 H280 V801 H282 V802 H283 V803
    H284 V808 H290 V824 H297 V825 H298 V828 H299 V827 H308 V826 H329 V827 H333 V829 H334 V839
    H335 V841 H350 V845 H352 V795 H360 V794 H361 V792 H362 V791 H378 V794 H390 V795 H397 V793
    H398 V792 H414 V795 H426 V836 H427 V800 H428 V797 H429 V796 H434 V795 H435 V794 H436 V793
    H451 V794 H454 V796 H462 V797 H465 V798 H466 V799 H481 V763 H482 V761 H495 V760 H498 V730
    H500 V729 H504 V728 H513 V727 H533 V728 H542 V729 H546 V730 H548 V731 H549 V742 H553 V743
    H559 V744 H560 V745 H561 V750 H564 V726 H565 V725 H568 V724 H571 V723 H582 V710 H583 V709
    H588 V691 H589 V690 H593 V689 H598 V678 H599 V677 H600 V676 H602 V675 H607 V674 H628 V675
    H637 V676 H638 V677 H639 V689 H648 V690 H649 V708 H650 V778 H653 V694 H654 V693 H655 V692
    H660 V691 H663 V689 H664 V688 H688 V689 H691 V691 H695 V692 H702 V694 H703 V759 H705 V760
    H707 V755 H712 V658 H713 V656 H714 V655 H719 V654 H727 V538 H728 V537 H733 V536 H735 V448
    H736 V447 H739 V446 H742 V441 H743 V419 H744 V400 H749 V348 H750 V347 H751 V346 H759 V347
    H760 V348 H761 V411 H762 V412 H763 V437 H764 V436 H766 V435 H772 V428 H773 V415 H774 V342
    H775 V341 H776 V340 H778 V339 H784 V340 H786 V342 H787 V395 H791 V408 H792 V443 H794 V444
    H797 V445 H801 V446 H802 V534 H806 V535 H811 V536 H817 V537 H822 V538 H823 V653 H829 V654
    H834 V655 H835 V785 H838 V751 H839 V708 H845 V632 H846 V631 H848 V630 H850 V615 H851 V614
    H853 V610 H859 V611 H860 V612 H861 V602 H862 V600 H864 V599 H866 V598 H871 V597 H872 V596
    H874 V595 H880 V596 H881 V597 H883 V598 H885 V599 H888 V600 H892 V601 H893 V612 H903 V613
    H904 V620 H906 V621 H907 V625 H908 V643 H909 V644 H910 V700 H911 V708 H914 V709 H918 V710
    H919 V792 H920 V820 H921 V776 H923 V775 H924 V774 H931 V757 H932 V755 H939 V749 H941 V747
    H942 V746 H944 V744 H950 V747 H955 V748 H960 V752 H965 V754 H971 V755 H974 V763 H977 V780
    H984 V748 H985 V747 H986 V746 H987 V745 H989 V744 H995 V743 H1002 V744 H1014 V745 H1016 V748
    H1019 V749 H1020 V750 H1022 V751 H1023 V753 H1025 V767 H1028 V762 H1029 V761 H1030 V758 H1031 V757
    H1034 V754 H1035 V753 H1041 V755 H1047 V757 H1048 V758 H1052 V759 H1053 V760 H1055 V761 H1056 V770
    H1059 V771 H1061 V773 H1062 V861 H1063 V719 H1064 V664 H1065 V663 H1072 V662 H1073 V660 H1074 V613
    H1075 V612 H1076 V608 H1077 V606 H1080 V604 H1081 V586 H1082 V585 H1086 V546 H1087 V545 H1094 V546
    H1095 V547 H1096 V549 H1097 V532 H1099 V531 H1106 V532 H1107 V533 H1108 V570 H1111 V571 H1112 V601
    H1114 V607 H1118 V608 H1119 V659 H1120 V660 H1123 V661 H1124 V662 H1125 V764 H1131 V765 H1135 V766
    H1137 V767 H1138 V768 H1139 V769 H1140 V774 H1142 V775 H1143 V776 H1145 V777 H1146 V778 H1147 V782
    H1149 V781 H1150 V780 H1151 V778 H1152 V777 H1153 V776 H1154 V774 H1155 V773 H1156 V772 H1157 V771
    H1158 V769 H1159 V768 H1160 V767 H1161 V765 H1162 V764 H1163 V762 H1164 V761 H1165 V760 H1166 V759
    H1167 V758 H1168 V756 H1169 V755 H1175 V756 H1176 V757 H1177 V758 H1178 V759 H1179 V761 H1180 V762
    H1181 V763 H1182 V764 H1183 V765 H1184 V766 H1185 V767 H1186 V769 H1187 V770 H1188 V771 H1189 V772
    H1190 V774 H1191 V775 H1192 V776 H1193 V777 H1194 V779 H1197 V741 H1203 V740 H1211 V739 H1220 V738
    H1237 V739 H1240 V740 H1247 V741 H1253 V742 H1257 V744 H1263 V743 H1281 V742 H1293 V648 H1294 V647
    H1295 V646 H1296 V645 H1301 V646 H1302 V647 H1303 V648 H1304 V649 H1305 V743 H1306 V756 H1312 V757
    H1313 V758 H1318 V759 H1321 V733 H1322 V690 H1323 V687 H1324 V684 H1325 V682 H1326 V680 H1327 V678
    H1328 V676 H1329 V674 H1330 V672 H1331 V671 H1332 V669 H1333 V667 H1334 V665 H1335 V663 H1336 V662
    H1337 V660 H1338 V659 H1339 V656 H1340 V654 H1341 V653 H1342 V651 H1343 V649 H1344 V647 H1345 V646
    H1346 V644 H1347 V642 H1348 V640 H1349 V639 H1350 V637 H1351 V606 H1358 V636 H1359 V638 H1360 V640
    H1361 V641 H1362 V642 H1363 V644 H1364 V646 H1365 V648 H1366 V649 H1367 V651 H1368 V652 H1369 V654
    H1370 V655 H1371 V657 H1372 V659 H1373 V661 H1374 V663 H1375 V664 H1376 V667 H1377 V669 H1378 V671
    H1379 V674 H1380 V675 H1381 V678 H1382 V680 H1383 V683 H1384 V686 H1385 V689 H1386 V797 H1395 V557
    H1396 V556 H1399 V555 H1400 V554 H1409 V553 H1411 V551 H1412 V550 H1416 V549 H1424 V548 H1429 V522
    H1430 V521 H1435 V522 H1436 V547 H1447 V548 H1452 V549 H1453 V550 H1455 V551 H1457 V552 H1460 V553
    H1463 V554 H1466 V555 H1469 V556 H1473 V557 H1476 V558 H1478 V559 H1479 V649 H1483 V648 H1495 V649
    H1497 V650 H1501 V651 H1504 V652 H1505 V653 H1506 V670 H1520 V669 H1536 V668 H1548 V599 H1549 V584
    H1550 V569 H1551 V556 H1552 V552 H1554 V551 H1555 V550 H1561 V551 H1563 V550 H1569 V551 H1575 V552
    H1586 V553 H1588 V554 H1589 V572 H1590 V597 H1591 V655 H1593 V656 H1601 V657 H1605 V658 H1607 V659
    H1608 V689 H1621 V690 H1631 V691 H1632 V692 H1633 V697 H1634 V698 H1639 V699 H1640 V738 H1641 V740
    H1656 V741 H1659 V742 H1668 V743 H1675 V744 H1676 V802 H1678 V798 H1680 V795 H1681 V660 H1682 V659
    H1686 V658 H1689 V644 H1694 V643 H1701 V642 H1702 V641 H1704 V640 H1710 V641 H1713 V642 H1714 V643
    H1722 V644 H1724 V657 H1725 V658 H1728 V659 H1732 V660 H1733 V822 H1734 V778 H1738 V777 H1742 V776
    H1743 V775 H1762 V776 H1763 V777 H1765 V778 H1769 V779 H1770 V840 H1771 V777 H1772 V776 H1779 V767
    H1780 V766 H1784 V765 H1804 V766 H1809 V767 H1810 V775 H1811 V776 H1816 V777 H1817 V778 H1818 V790
    H1821 V791 H1822 V800 H1829 V801 H1832 V802 H1834 V803 H1835 V820 H1836 V816 H1837 V815 H1842 V814
    H1845 V806 H1846 V805 H1850 V804 H1863 V803 H1870 V804 H1879 V805 H1882 V806 H1883 V827 H1884 V828
    H1895 V856 H1905 V855 H1906 V854 H1910 V853 H1914 V852 H1917 V851 H1920 V0 Z`);

  // v6's harmonic field. Cache two periods of linework at resize, then
  // translate them together. Integer frequencies make the wrap seamless.
  function prepareField(width, height, spacing, swell) {
    const fine = new Path2D(), ridges = new Path2D();
    const extra = Math.ceil((85 * swell + 100) / spacing);
    for (let i = -extra; i <= height / spacing + extra; i++) {
      const path = i % 5 ? fine : ridges;
      // Smaller phase steps keep adjacent lines apart in tight bends.
      const phase = i * .65;
      for (let j = 0; j <= 640; j++) {
        const a = j * TAU / 320;
        const x = j * width / 320;
        const y = i * spacing + swell * (
          42 * Math.sin(2 * a + phase * .068) + 23 * Math.sin(4 * a - phase * .095)
          + 12 * Math.sin(7 * a + phase * .11) + 4 * Math.cos(12 * a - phase * .13));
        if (j === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
    }
    return { fine, ridges, width };
  }

  function drift(ctx, field, distance, offset, ink, ridgeInk, weight) {
    ctx.save();
    ctx.translate(-(distance % field.width), offset);
    ctx.strokeStyle = ink;
    ctx.lineWidth = weight;
    ctx.stroke(field.fine);
    ctx.strokeStyle = ridgeInk;
    ctx.lineWidth = weight * 1.35;
    ctx.stroke(field.ridges);
    ctx.restore();
  }

  function skyGradient(mid, peak) {
    const ink = sky.createLinearGradient(0, 195, 0, 885);
    ink.addColorStop(0, '#2E6BFF00');
    ink.addColorStop((380 - 195) / 690, mid);
    ink.addColorStop((760 - 195) / 690, peak);
    ink.addColorStop(1, '#2E6BFF14');
    return ink;
  }

  const waves = prepareField(IMG_W, 920, 5.5, 0.85);
  let scale, left, right, mapField, workTop, workHeight, viewport, skyInk, skyRidgeInk;
  function sizeCanvas(ctx, dpr) {
    const c = ctx.canvas;
    const rect = c.getBoundingClientRect();
    c.width = Math.max(1, Math.round(rect.width * dpr));
    c.height = Math.max(1, Math.round(rect.height * dpr));
    ctx.scale(c.width / rect.width, c.height / rect.height);
    return rect;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const frame = stage.getBoundingClientRect();
    // Same cover transform and 40% bottom anchor as the unmodified <img>.
    scale = Math.max(frame.width / IMG_W, frame.height / IMG_H);
    left = (IMG_W - frame.width / scale) * .4;
    right = left + frame.width / scale;
    // Preserve the headline fade and beacon visibility as the band grows
    // from 48% to 72% of the stage. Match site.css's mobile breakpoint.
    sky.canvas.style.maskImage = matchMedia('(max-width: 820px)').matches
      ? 'linear-gradient(transparent 8%, black 23.333%)'
      : 'radial-gradient(ellipse 49% 72% at top left, transparent 45%, black 80%)';
    for (const ctx of [sky, crest]) {
      const band = sizeCanvas(ctx, dpr);
      ctx.translate(-left * scale, frame.bottom - band.top - IMG_H * scale);
      ctx.scale(scale, scale);
    }
    skyInk = skyGradient('#2E6BFF2D', '#4A80FF3C');
    skyRidgeInk = skyGradient('#4A80FF34', '#7FB0FF44');

    // Feather the animated lines directly behind the coordinate label.
    const label = document.querySelector('.coordinates').getBoundingClientRect();
    const band = crest.canvas.getBoundingClientRect();
    const cx = label.left - band.left + label.width / 2;
    const cy = label.top - band.top + label.height / 2;
    crest.canvas.style.maskImage = `radial-gradient(ellipse ${label.width * .85}px
      ${label.height * 2.4}px at ${cx}px ${cy}px, #0003 65%, black)`;

    const area = sizeCanvas(map, dpr);
    viewport = window.innerHeight;
    workTop = area.top + window.scrollY;
    workHeight = area.height;
    mapField = prepareField(Math.max(920, area.width), area.height, 9, 1.7);
    render(true);
  }

  // Sample the printed ridge once, at the same four-pixel step as the paths.
  const ridge = Array.from({ length: IMG_W / 4 + 2 }, (_, j) => {
    const x = j * 4;
    return 990 - 22 * Math.exp(-(((x - 1089) / 240) ** 2))
      + 8 / (1 + Math.exp((x - 355) / 45))
      + 5 / (1 + Math.exp((1540 - x) / 55));
  });

  const lamps = [
    [63, 935, 1.3], [183, 927, 1.1], [274, 943, 1.6], [411, 932, 1.2],
    [515, 918, 1.5], [552, 925, 1], [706, 940, 1.4], [864, 913, 1.2],
    [965, 926, 1.7], [1108, 915, 1.3], [1239, 935, 1.1], [1301, 930, 1.5],
    [1465, 943, 1.8], [1584, 917, 1.2], [1772, 927, 1.4], [1869, 938, 1.1]
  ];

  function nightAir(t) {
    crest.save();
    const mist = crest.createLinearGradient(0, 908, 0, 985);
    mist.addColorStop(0, '#2E6BFF00');
    mist.addColorStop(.54, '#2E6BFF');
    mist.addColorStop(1, '#2E6BFF00');
    crest.globalAlpha = .10 + .012 * Math.sin(t * .46);
    crest.fillStyle = mist;
    crest.fillRect(left, 908, right - left, 77);
    for (let i = 0; i <= 5; i++) {
      const x = i * 384 + 75 * Math.sin(t * .21 + i);
      const y = 946 + 7 * Math.sin(t * .32 + i * 2);
      crest.save();
      crest.translate(x, y);
      crest.scale(355, 32);
      const haze = crest.createRadialGradient(0, 0, 0, 0, 0, 1);
      haze.addColorStop(0, '#4A80FF');
      haze.addColorStop(1, '#4A80FF00');
      crest.fillStyle = haze;
      crest.globalAlpha = .055 + .02 * Math.sin(t * .57 + i * 2);
      crest.fillRect(-1, -1, 2, 2);
      crest.restore();
    }
    lamps.forEach(([x, y, r], i) => {
      if (x < left - 10 || x > right + 10) return;
      const shimmer = .64 + .22 * Math.sin(t * (1.3 + i * .047) + 2.4 * i)
        + .09 * Math.sin(t * 3.1 + i);
      const halo = crest.createRadialGradient(x, y, 0, x, y, 5 * r);
      halo.addColorStop(0, '#F09C3099');
      halo.addColorStop(1, '#F09C3000');
      crest.globalAlpha = shimmer;
      crest.fillStyle = halo;
      crest.fillRect(x - 10, y - 10, 20, 20);
      crest.fillStyle = i % 3 ? '#F7E2C4' : '#F09C30';
      crest.beginPath();
      crest.arc(x, y, r, 0, TAU);
      crest.fill();
    });
    crest.restore();
  }

  function terrain(t) {
    crest.clearRect(0, 0, IMG_W, IMG_H);
    if (ground === 'b') nightAir(t);
    const wave = (t * 60 + 1180) % (IMG_W + 800) - 400;
    const sheen = crest.createLinearGradient(wave - 400, 0, wave + 400, 0);
    sheen.addColorStop(0, '#4A80FF00');
    sheen.addColorStop(.5, '#8FC2FF');
    sheen.addColorStop(1, '#4A80FF00');
    const start = Math.max(0, Math.floor(left / 4) * 4);
    for (let i = 0; i < 24; i++) {
      crest.beginPath();
      for (let x = start; x <= right + 4; x += 4) {
        const y = ridge[x / 4] + i * 3.8
          + (2.2 + i * .19) * Math.sin(x * .021 - t * .55 + i * .19)
          + 1.65 * Math.sin(x * .043 + t * .38 + i * .32)
          + .85 * Math.cos(x * .072 - t * .23);
        if (x === start) crest.moveTo(x, y);
        else crest.lineTo(x, y);
      }
      crest.lineWidth = i % 4 ? .85 : 1.35;
      crest.globalAlpha = .78 * (1 - i / 24) ** 1.25;
      crest.strokeStyle = i % 4 ? '#4A80FF' : '#7FB0FF';
      crest.stroke();
      if (i < 8) {
        crest.strokeStyle = sheen;
        crest.globalAlpha = .52 * (1 - i / 8);
        crest.stroke();
      }
    }
    crest.globalAlpha = 1;
  }

  // A 60ms rise and 80ms peak, then an exponential tail down to black.
  function flash(age) {
    if (age < .06) return age / .06;
    if (age < .14) return 1;
    return Math.max(0, (Math.exp(-4 * (age - .14)) - .04) / .96);
  }

  function drawBeacon(b, pulse) {
    // Dim the baked-in red ink between pulses, keeping the masts intact.
    const shade = sky.createRadialGradient(b.x, b.y, 1.7, b.x, b.y, 6);
    shade.addColorStop(0, '#000');
    shade.addColorStop(1, 'transparent');
    sky.globalAlpha = .86 * (1 - pulse);
    sky.fillStyle = shade;
    sky.fillRect(b.x - 6, b.y - 6, 12, 12);

    if (!pulse) return;
    const r = 10 + 16 * pulse;
    const glow = sky.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
    glow.addColorStop(0, '#FF3B3B');
    glow.addColorStop(.16, '#FF3B3BC0');
    glow.addColorStop(.45, '#E43C3C48');
    glow.addColorStop(1, '#E43C3C00');
    sky.globalAlpha = .95 * pulse;
    sky.fillStyle = glow;
    sky.fillRect(b.x - r, b.y - r, 2 * r, 2 * r);
    sky.fillStyle = '#FFF6F2';
    sky.globalAlpha = pulse;
    sky.beginPath();
    sky.arc(b.x, b.y, 1.6 + .9 * pulse, 0, TAU);
    sky.fill();
    if (b.glint && pulse > .75) {
      const arm = 6 * pulse;
      sky.globalAlpha = .35 * pulse;
      sky.strokeStyle = '#FFF6F2';
      sky.lineWidth = .8;
      sky.beginPath();
      sky.moveTo(b.x - arm, b.y);
      sky.lineTo(b.x + arm, b.y);
      sky.moveTo(b.x, b.y - arm);
      sky.lineTo(b.x, b.y + arm);
      sky.stroke();
    }
  }

  function blink(t) {
    for (const { period, phase, masts } of buildings) {
      const pulse = flash((t + phase) % period);
      for (const mast of masts) drawBeacon(mast, pulse);
    }
    sky.globalAlpha = 1;
  }

  let seconds = 0, last = null, pending = 0, manual = false;
  function render(all = false) {
    const scroll = window.scrollY;
    if (all || scroll < workTop) {
      sky.clearRect(0, 0, IMG_W, IMG_H);
      sky.save();
      sky.clip(openSky);
      const lift = 3 * Math.sin(TAU * seconds / 14);
      drift(sky, waves, 8.5 * seconds, lift, skyInk, skyRidgeInk, Math.max(0.75, 0.65 / scale));
      sky.restore();
      blink(seconds);
      terrain(seconds);
    }
    if (all || scroll + viewport > workTop) {
      const offset = reduced.matches ? 0 : Math.min(80, Math.max(-80, (scroll - workTop) * .07));
      map.clearRect(0, 0, mapField.width, workHeight);
      drift(map, mapField, 7.5 * seconds, offset, '#2E6BFF29', '#4A80FF34', .75);
    }
  }

  function schedule() {
    if (!pending && !manual && !reduced.matches && !document.hidden) {
      pending = requestAnimationFrame(loop);
    }
  }
  function loop(now) {
    pending = 0;
    if (last === null) last = now;
    // A single clock drives all visible layers at up to 30 fps.
    if (now - last >= 1000 / 30 - 1) {
      seconds += (now - last) / 1000;
      last = now;
      render();
    }
    schedule();
  }
  function resetClock() {
    cancelAnimationFrame(pending);
    pending = 0;
    last = null;
    if (manual || !document.hidden) render(true);
    schedule();
  }

  // The capture driver supplies exact times, independent of PNG encoding speed.
  window.__setGround = () => {
    terrain(seconds);
  };
  window.__renderFrame = time => {
    manual = true;
    if (!reduced.matches) seconds = time;
    resetClock();
  };
  window.__resumeLive = () => { manual = false; resetClock(); };
  window.__protoReady = () => {
    const img = document.querySelector('.stage img');
    return !!img && img.naturalWidth === PLATE_W && img.naturalHeight === PLATE_H;
  };
  document.addEventListener('visibilitychange', resetClock);
  reduced.addEventListener('change', resetClock);
  window.addEventListener('resize', resize);
  const observer = new ResizeObserver(resize);
  observer.observe(hero);
  observer.observe(work);
  resize();
  schedule();
})();
