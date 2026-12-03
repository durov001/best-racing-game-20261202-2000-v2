// render.js — all screen drawing on the 1024x640 canvas. Screens are
// real game states (circuits / garage / race / finish), drawn from live
// state every frame. Written fresh for the V2 rebuild.
(function (root) {
  'use strict';
  var D = root.BBData, A = root.BBArt, T = root.BBTrack, S = root.BBSim;
  var W = 1024, H = 640;

  function txt(ctx, s, x, y, font, color, align, base) {
    ctx.font = font; ctx.fillStyle = color;
    ctx.textAlign = align || 'left'; ctx.textBaseline = base || 'alphabetic';
    ctx.fillText(s, x, y);
  }

  function keyChip(ctx, label, x, y) {
    ctx.font = 'bold 11px Arial';
    var w = ctx.measureText(label).width + 14;
    A.rr(ctx, x, y, w, 20, 4);
    ctx.fillStyle = '#f4ead3'; ctx.fill();
    ctx.fillStyle = '#0d1b2e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + 11);
    return w;
  }

  function goldBar(ctx, x, y, w) {
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(x, y, w, 4);
  }

  // Game title in the Drift Max Pro style: huge bold condensed italic,
  // "TURBO SALT" in `base` + "PRO" in a red-to-orange gradient, drawn
  // with the canvas's own text code (no pasted logo image). Draws the
  // two parts as one centred group and returns the total width.
  // mode 'right': cx is the RIGHT edge (circuits footer wordmark).
  // base defaults to near-black (garage cream ribbon); the circuits
  // footer passes white — near-black on the navy footer is invisible.
  function drawTitle(ctx, cx, y, px, mode, base) {
    var font = 'italic 900 ' + px + 'px Arial';
    ctx.font = font;
    var a = 'TURBO SALT ', b = 'PRO';
    var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    var x0 = mode === 'right' ? cx - (wa + wb) : cx - (wa + wb) / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = base || '#141414';
    ctx.fillText(a, x0, y);
    var g = ctx.createLinearGradient(x0 + wa, 0, x0 + wa + wb, 0);
    g.addColorStop(0, '#e5322d'); g.addColorStop(1, '#ff7a1a');
    ctx.fillStyle = g;
    ctx.fillText(b, x0 + wa, y);
    return wa + wb;
  }

  // ---------------- CIRCUIT SELECT ----------------
  function drawCircuits(ctx, game) {
    var i, c, col, row, x, y;
    // Background: deep navy with diagonal sheen + grain.
    ctx.fillStyle = D.PALETTE.navy;
    ctx.fillRect(0, 0, W, H);
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'rgba(46,90,140,0.35)');
    g.addColorStop(0.5, 'rgba(13,27,46,0)');
    g.addColorStop(1, 'rgba(20,60,110,0.30)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
    for (i = -H; i < W; i += 46) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + H, H); ctx.stroke();
    }
    ctx.restore();
    A.speckle(ctx, 0, 0, W, H, 260, '#ffffff', 11);
    // Header.
    txt(ctx, 'SINGLE RACE', 28, 34, 'bold 15px Arial', '#f2b705');
    txt(ctx, 'CHOOSE A CIRCUIT', 28, 78, 'italic 900 44px Arial', '#ffffff');
    txt(ctx, '6 CIRCUITS · 12 CARS · 3 LAPS EACH · 1 CHAMPION', 28, 100, 'bold 12px Arial', '#8fa3bd');
    // Red / white / blue slashes top-right.
    ctx.save(); ctx.translate(868, 26);
    ctx.fillStyle = '#e5322d'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(52, 0); ctx.lineTo(40, 14); ctx.lineTo(-12, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(58, 0); ctx.lineTo(96, 0); ctx.lineTo(84, 14); ctx.lineTo(46, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2f6db3'; ctx.beginPath(); ctx.moveTo(102, 0); ctx.lineTo(140, 0); ctx.lineTo(128, 14); ctx.lineTo(90, 14); ctx.closePath(); ctx.fill();
    ctx.restore();
    // Cards.
    for (i = 0; i < 6; i++) {
      c = D.CIRCUITS[i];
      col = i % 3; row = (i / 3) | 0;
      x = 28 + col * 332; y = 122 + row * 224;
      drawCircuitCard(ctx, c, x, y, 304, 204, game.selCircuit === i);
    }
    // Footer.
    var fx = 28, fy = 592;
    fx += keyChip(ctx, '← → ↑ ↓', fx, fy) + 8;
    txt(ctx, 'CHOOSE', fx, fy + 14, 'bold 12px Arial', '#f4ead3'); fx += 62;
    fx += keyChip(ctx, 'ENTER', fx, fy) + 8;
    txt(ctx, 'SELECT', fx, fy + 14, 'bold 12px Arial', '#f4ead3'); fx += 62;
    fx += keyChip(ctx, 'ESC', fx, fy) + 8;
    txt(ctx, 'BACK', fx, fy + 14, 'bold 12px Arial', '#f4ead3');
    // Wordmark at thumbnail-legible scale (round 4): 32 px, right edge
    // x=996, baseline 613 — cap top ~590, clear of the cards (end y550)
    // and of the key chips (end x~376, wordmark starts x~714).
    // White "TURBO SALT": near-black is invisible on the navy footer.
    drawTitle(ctx, 1024 - 28, fy + 21, 32, 'right', '#ffffff');
  }

  function drawCircuitCard(ctx, c, x, y, w, h, selected) {
    // Card body.
    ctx.fillStyle = '#131f38';
    A.rr(ctx, x, y, w, h, 6); ctx.fill();
    ctx.strokeStyle = selected ? '#e5322d' : 'rgba(255,255,255,0.10)';
    ctx.lineWidth = selected ? 3 : 1;
    A.rr(ctx, x, y, w, h, 6); ctx.stroke();
    // Minimap panel.
    var mw = 148, mh = 122;
    ctx.fillStyle = c.mapBg;
    A.rr(ctx, x + 10, y + 10, mw, mh, 4); ctx.fill();
    var pts = T.minimapControlPoints(c, x + 10, y + 10, mw, mh);
    A.drawMinimap(ctx, pts, { flag: true, width: 5 });
    // Tag chip.
    ctx.fillStyle = 'rgba(10,18,32,0.85)';
    ctx.font = 'bold 10px Arial';
    var tw = ctx.measureText(c.tag).width + 12;
    A.rr(ctx, x + 14, y + 14, tw, 18, 3); ctx.fill();
    txt(ctx, c.tag, x + 20, y + 27, 'bold 10px Arial', '#fff');
    // Right info column.
    var ix = x + mw + 22;
    txt(ctx, c.num, ix, y + 30, 'bold 14px Arial', '#f2b705');
    var name = c.name.split(' ');
    txt(ctx, name[0], ix, y + 52, 'bold 17px Arial', '#fff');
    txt(ctx, name.slice(1).join(' ') || '', ix, y + 72, 'bold 17px Arial', '#fff');
    var stats = [[c.km.toFixed(2), 'KM'], [String(c.corners), 'CORNERS'], [String(c.laps), 'LAPS']];
    var sy = y + 92;
    stats.forEach(function (st) {
      txt(ctx, st[0], ix, sy, 'bold 15px Arial', '#f2b705');
      txt(ctx, st[1], ix + 52, sy, 'bold 11px Arial', '#8fa3bd');
      sy += 20;
    });
    // Description.
    ctx.fillStyle = '#f4ead3';
    ctx.font = 'italic 12.5px Arial';
    wrapText(ctx, c.desc, x + 10, y + 152, w - 20, 17);
    // Per-card stat row (fills the empty lower band): apexes per lap,
    // apex calls per race, and the track record — a genuine derived
    // value (circuit length / the sim's reference pace, 58% of 352 km/h).
    var rec = c.len / (S.ms(352) * 0.58);
    var statLine = c.corners + ' APEX / LAP  ·  ' + (c.corners * c.laps) + ' CALLS  ·  REC ' + S.fmtTime(rec);
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(x + 10, y + h - 30, w - 20, 2);
    txt(ctx, statLine, x + 10, y + h - 12, 'bold 11px Arial', '#f2b705');
  }

  function wrapText(ctx, text, x, y, maxW, lh) {
    var words = text.split(' '), line = '', i, test;
    for (i = 0; i < words.length; i++) {
      test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y); line = words[i]; y += lh;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, y);
  }

  // ---------------- GARAGE ----------------
  function drawGarage(ctx, game) {
    var car = D.CARS[game.selCar], i;
    // Backdrop: warm diagonal wash + checkered top band.
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#e8dcc0'); g.addColorStop(0.5, '#d9cba6'); g.addColorStop(1, '#c9b98f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = '#8a7a52';
    ctx.beginPath(); ctx.moveTo(0, 640); ctx.lineTo(1024, 180); ctx.lineTo(1024, 640); ctx.closePath(); ctx.fill();
    ctx.restore();
    A.checkeredBand(ctx, 0, 40, W, 52, 26);
    ctx.fillStyle = 'rgba(244,234,211,0.92)';
    ctx.fillRect(0, 40, W, 3); ctx.fillRect(0, 89, W, 3);
    // Cream ribbon so the title reads on the checker. Sized for the
    // full TURBO SALT PRO wordmark at 40 px (measured ~470 px wide).
    ctx.fillStyle = 'rgba(244,234,211,0.94)';
    A.rr(ctx, 512 - 280, 42, 560, 48, 8); ctx.fill();
    drawTitle(ctx, W / 2, 80, 40);
    // Top bar chips.
    var bx = 16;
    bx = chip(ctx, '★  LV 9', bx, 8, '#131f38', '#f2b705') + 8;
    bx = chip(ctx, '4/12 CARS', bx, 8, '#131f38', '#f4ead3') + 8;
    bx = chip(ctx, 'YOU', bx, 8, '#131f38', '#f4ead3');
    var rx = W - 16;
    rx = chipR(ctx, '4,250  +', rx, 8, '#131f38', '#f2b705');
    rx = chipR(ctx, '8', rx, 8, '#e5322d', '#fff') - 8;
    rx = chipR(ctx, 'SHOP', rx, 8, '#131f38', '#f4ead3') - 8;
    rx = chipR(ctx, 'TASKS', rx, 8, '#131f38', '#f4ead3');
    // Performance panel (left) — taller so the rank line sits inside.
    drawPerfPanel(ctx, car, 16, 104, 208, 212);
    // Upgrades panel (right).
    drawUpgrades(ctx, 800, 104, 208, 296);
    // Hero car centre stage: depth band behind + glow + contact shadow.
    // The hero is the big side-GT profile (520 wide, ~218 tall = 34% of
    // the frame) — the cover subject, so it dominates the screen.
    var depth = ctx.createLinearGradient(0, 118, 0, 300);
    depth.addColorStop(0, 'rgba(90,70,30,0)');
    depth.addColorStop(1, 'rgba(90,70,30,0.22)');
    ctx.fillStyle = depth;
    ctx.fillRect(200, 118, 624, 212);
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(512, 246, 260, 70, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    var model = car.name.split(' ').slice(-1)[0];
    A.drawCarSideGT(ctx, 252, 340, 520, car.color, { num: '27', model: model });
    // Name + class + stars.
    txt(ctx, car.name, 512, 360, 'bold 21px Arial', '#0d1b2e', 'center');
    ctx.fillStyle = '#f2b705';
    A.rr(ctx, 512 - 52, 368, 104, 24, 5); ctx.fill();
    txt(ctx, 'CLASS ' + car.cls, 512, 385, 'bold 13px Arial', '#0d1b2e', 'center');
    A.starRow(ctx, 512, 404, car.stars, 5, 17, '#c98f04');
    // Arrows — at the footer flanks now: the hero car fills the whole
    // centre stage, so side arrows would sit on the bodywork.
    arrowBtn(ctx, 272, 615, -1);
    arrowBtn(ctx, 752, 615, 1);
    // Car grid 6x2.
    for (i = 0; i < 12; i++) {
      var col = i % 6, row = (i / 6) | 0;
      drawCarCard(ctx, D.CARS[i], 16 + col * 166, 412 + row * 88, 152, 84, game.selCar === i);
    }
    // Footer buttons.
    ctx.fillStyle = '#131f38';
    A.rr(ctx, 512 - 190, 600, 110, 30, 6); ctx.fill();
    txt(ctx, '◀  BACK', 512 - 135, 620, 'bold 13px Arial', '#f4ead3', 'center');
    ctx.fillStyle = '#f2b705';
    A.rr(ctx, 512 - 60, 600, 250, 30, 6); ctx.fill();
    txt(ctx, 'DRIVE THIS CAR', 512 + 65, 620, 'bold 13px Arial', '#0d1b2e', 'center');
    // Counts line under the checker band — true for the SELECTED
    // circuit (its corners and laps), not a generic tagline.
    var sc = D.CIRCUITS[game.selCircuit];
    txt(ctx, '6 CIRCUITS · 12 CARS · 5 RIVALS · ' + sc.corners + ' CORNERS · ' + sc.laps + ' LAPS TO GLORY',
      512, 103, 'bold 11px Arial', 'rgba(13,27,46,0.55)', 'center');
  }

  function chip(ctx, label, x, y, bg, fg) {
    ctx.font = 'bold 12px Arial';
    var w = ctx.measureText(label).width + 18;
    ctx.fillStyle = bg; A.rr(ctx, x, y, w, 24, 12); ctx.fill();
    txt(ctx, label, x + w / 2, y + 16, 'bold 12px Arial', fg, 'center');
    return x + w;
  }
  function chipR(ctx, label, rightX, y, bg, fg) {
    ctx.font = 'bold 12px Arial';
    var w = ctx.measureText(label).width + 18;
    ctx.fillStyle = bg; A.rr(ctx, rightX - w, y, w, 24, 12); ctx.fill();
    txt(ctx, label, rightX - w / 2, y + 16, 'bold 12px Arial', fg, 'center');
    return rightX - w;
  }

  function arrowBtn(ctx, cx, cy, dir) {
    ctx.fillStyle = '#f2b705';
    ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 2;
    A.rr(ctx, cx - 22, cy - 22, 44, 44, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0d1b2e';
    ctx.beginPath();
    if (dir < 0) { ctx.moveTo(cx + 8, cy - 12); ctx.lineTo(cx - 10, cy); ctx.lineTo(cx + 8, cy + 12); }
    else { ctx.moveTo(cx - 8, cy - 12); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx - 8, cy + 12); }
    ctx.closePath(); ctx.fill();
  }

  function drawPerfPanel(ctx, car, x, y, w, h) {
    ctx.fillStyle = '#131f38';
    A.rr(ctx, x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 2;
    A.rr(ctx, x, y, w, h, 8); ctx.stroke();
    txt(ctx, 'PERFORMANCE', x + 12, y + 24, 'bold 14px Arial', '#f2b705');
    var rows = [
      ['TOP SPEED', car.top, 280], ['ACCELERATION', car.acc, 100],
      ['HANDLING', car.han, 100], ['NITRO', car.nit, 100]
    ];
    var ry = y + 44;
    rows.forEach(function (r) {
      txt(ctx, r[0], x + 12, ry, 'bold 11px Arial', '#f4ead3');
      txt(ctx, r[1].toFixed(1), x + w - 12, ry, 'bold 13px Arial', '#fff', 'right');
      A.bar(ctx, x + 12, ry + 6, w - 24, 8, r[1] / r[2], '#2ea8ff');
      ry += 30;
    });
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    A.rr(ctx, x + 10, ry + 2, w - 20, 42, 6); ctx.fill();
    txt(ctx, car.score.toLocaleString('en-US') + '/' + D.MAX_SCORE.toLocaleString('en-US'), x + w / 2, ry + 20, 'bold 16px Arial', '#fff', 'center');
    txt(ctx, 'CLASS ' + car.cls + ' · RANK', x + w / 2, ry + 35, 'bold 11px Arial', '#f2b705', 'center');
  }

  function drawUpgrades(ctx, x, y, w, h) {
    ctx.fillStyle = '#131f38';
    A.rr(ctx, x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 2;
    A.rr(ctx, x, y, w, h, 8); ctx.stroke();
    txt(ctx, 'UPGRADES', x + 12, y + 22, 'bold 13px Arial', '#f2b705');
    var rows = [['ENGINE', 3, 'BUY 800'], ['TIRES', 2, 'BUY 500'], ['AERO', 4, 'BUY 600'], ['BOOST', 2, 'BUY 400']];
    var ry = y + 40;
    rows.forEach(function (r) {
      txt(ctx, r[0], x + 12, ry, 'bold 11px Arial', '#f4ead3');
      var px = x + 78, i;
      for (i = 0; i < 5; i++) {
        ctx.fillStyle = i < r[1] ? '#f2b705' : 'rgba(255,255,255,0.18)';
        ctx.beginPath(); ctx.arc(px + i * 11, ry - 4, 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f2b705';
      A.rr(ctx, x + w - 66, ry - 13, 56, 17, 4); ctx.fill();
      txt(ctx, r[2], x + w - 38, ry, 'bold 9px Arial', '#0d1b2e', 'center');
      ry += 22;
    });
    txt(ctx, 'REPAINT', x + 12, ry + 2, 'bold 11px Arial', '#f2b705');
    var finishes = [['SOLID', 0], ['METALLIC 300', 1], ['MATTE 300', 0], ['PEARL 2', 0], ['CHROME 5', 0]];
    var fx = x + 12, fy = ry + 10, fi;
    finishes.forEach(function (f, idx) {
      ctx.font = 'bold 9px Arial';
      var fw = ctx.measureText(f[0]).width + 12;
      if (fx + fw > x + w - 10) { fx = x + 12; fy += 19; }
      ctx.fillStyle = idx === 0 ? '#f2b705' : 'rgba(255,255,255,0.14)';
      A.rr(ctx, fx, fy, fw, 16, 4); ctx.fill();
      txt(ctx, f[0], fx + fw / 2, fy + 11, 'bold 9px Arial', idx === 0 ? '#0d1b2e' : '#f4ead3', 'center');
      fx += fw + 5;
    });
    // Swatch grids.
    swatches(ctx, 'BODY', x + 12, fy + 26, ['#e5322d', '#f2b705', '#2ec4b6', '#7b2ff7', '#ff7a1a', '#3ecf5a', '#19b8d8', '#f4ead3', '#22242a', '#c0392b']);
    swatches(ctx, 'ACCENT', x + 12, fy + 52, ['#e5322d', '#f2b705', '#2ec4b6', '#7b2ff7', '#ff7a1a', '#3ecf5a', '#19b8d8', '#f4ead3', '#22242a', '#ffffff']);
    var by = fy + 74;
    txt(ctx, 'STRIPES  OFF  200', x + 12, by, 'bold 10px Arial', '#f4ead3');
    txt(ctx, 'RIMS', x + 12, by + 16, 'bold 10px Arial', '#f4ead3');
    txt(ctx, 'CALIPERS', x + 12, by + 32, 'bold 10px Arial', '#f4ead3');
  }

  function swatches(ctx, label, x, y, colors) {
    txt(ctx, label, x, y, 'bold 10px Arial', '#f4ead3');
    var sx = x + 58, i;
    colors.forEach(function (c, idx) {
      ctx.fillStyle = c;
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1;
      ctx.fillRect(sx + idx * 14, y - 9, 12, 12);
      ctx.strokeRect(sx + idx * 14, y - 9, 12, 12);
    });
  }

  function drawCarCard(ctx, car, x, y, w, h, selected) {
    ctx.fillStyle = '#131f38';
    A.rr(ctx, x, y, w, h, 6); ctx.fill();
    ctx.strokeStyle = selected ? '#f2b705' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = selected ? 3 : 1;
    A.rr(ctx, x, y, w, h, 6); ctx.stroke();
    // Mini car on navy.
    ctx.fillStyle = '#1d2f52';
    A.rr(ctx, x + 6, y + 6, w - 12, 34, 4); ctx.fill();
    A.drawCarSide(ctx, x + 26, y + 36, w - 52, car.color, { spoiler: true });
    var lines = car.name.split(' ');
    txt(ctx, lines[0], x + w / 2, y + 56, 'bold 10.5px Arial', '#fff', 'center');
    txt(ctx, lines.slice(1).join(' '), x + w / 2, y + 68, 'bold 10.5px Arial', '#fff', 'center');
    ctx.font = 'bold 10px Arial';
    var clsLabel = 'CLASS ' + car.cls + '  ';
    var clsW = ctx.measureText(clsLabel).width;
    var starW = car.stars * 10;
    var totalW = clsW + starW, sx = x + (w - totalW) / 2;
    txt(ctx, clsLabel, sx, y + 80, 'bold 10px Arial', '#f2b705');
    ctx.fillStyle = '#f2b705';
    ctx.font = '10px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    var st = '', si;
    for (si = 0; si < car.stars; si++) st += '★';
    ctx.fillText(st, sx + clsW, y + 80);
  }

  var api = { drawCircuits: drawCircuits, drawGarage: drawGarage, txt: txt, keyChip: keyChip,
    wrapText: wrapText, goldBar: goldBar, W: W, H: H };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BBRender = api;
})(typeof window !== 'undefined' ? window : globalThis);
