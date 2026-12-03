// art.js — all canvas drawing helpers. Every visual is drawn fresh in
// code: bezier silhouettes, gradients, soft shadows. No images, no assets.
(function (root) {
  'use strict';

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function shade(hex, f) {
    // f < 1 darkens, > 1 lightens.
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
    var g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
    var b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function vgrad(ctx, x, y, w, h, stops) {
    var g = ctx.createLinearGradient(x, y, x, y + h);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }

  // Deterministic speckle texture (seeded).
  function speckle(ctx, x, y, w, h, n, color, seed) {
    var s = seed || 7, i, px, py;
    ctx.save();
    ctx.fillStyle = color;
    for (i = 0; i < n; i++) {
      s = (s * 16807) % 2147483647;
      px = x + (s / 2147483647) * w;
      s = (s * 16807) % 2147483647;
      py = y + (s / 2147483647) * h;
      ctx.globalAlpha = 0.05 + (s % 10) / 120;
      ctx.fillRect(px, py, 1.6, 1.6);
    }
    ctx.restore();
  }

  function vignette(ctx, W, H, a) {
    var g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(4,8,18,' + (a || 0.28) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function checkerRow(ctx, x, y, w, h, cells) {
    var cw = w / cells, i;
    for (i = 0; i < cells; i++) {
      ctx.fillStyle = i % 2 ? '#0a0a0a' : '#ffffff';
      ctx.fillRect(x + i * cw, y, cw, h);
    }
  }

  function checkeredBand(ctx, x, y, w, h, cell) {
    var rows = Math.max(1, Math.round(h / cell)), cols = Math.max(1, Math.round(w / cell));
    var i, j;
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
      ctx.fillStyle = (i + j) % 2 ? '#111' : '#fff';
      ctx.fillRect(x + i * cell, y + j * cell, cell, cell);
    }
  }

  function softShadow(ctx, x, y, w, h, a) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,' + (a || 0.35) + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // F1-style open wheel: dark tyre with a radial sheen, light sidewall
  // ring, multi-spoke rim, centre-lock nut. r = tyre radius.
  function drawWheel(ctx, x, y, r, rim) {
    ctx.save();
    // Tyre — radial gradient so the rubber has volume, not a flat disc.
    var tg = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r);
    tg.addColorStop(0, '#232529');
    tg.addColorStop(0.7, '#0c0c0f');
    tg.addColorStop(1, '#000000');
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    // Sidewall ring + top highlight arc.
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = Math.max(1, r * 0.045);
    ctx.beginPath(); ctx.arc(x, y, r * 0.86, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.beginPath(); ctx.arc(x, y, r * 0.94, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    // Rim: light disc, dark hub, 8 thin spokes, centre-lock nut.
    ctx.fillStyle = rim || '#cfd6de';
    ctx.beginPath(); ctx.arc(x, y, r * 0.60, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22242a';
    ctx.beginPath(); ctx.arc(x, y, r * 0.30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,22,28,0.85)';
    ctx.lineWidth = Math.max(1, r * 0.07);
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2 + 0.2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.30, y + Math.sin(a) * r * 0.30);
      ctx.lineTo(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58);
      ctx.stroke();
    }
    ctx.fillStyle = '#f2b705';
    ctx.beginPath(); ctx.arc(x, y, r * 0.10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Red brake-caliper tick at ~2 o'clock on a round wheel.
  function caliper(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.8);
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(r * 0.30, -3, r * 0.22, 6);
    ctx.restore();
  }

  // Exhaust flame: deterministic teardrop (orange outer, yellow core)
  // pointing backward (-x). s = flame length in px.
  function flame(ctx, x, y, s) {
    ctx.save();
    var g = ctx.createLinearGradient(x, y, x - s, y);
    g.addColorStop(0, 'rgba(255,214,64,0.95)');
    g.addColorStop(0.5, 'rgba(255,122,26,0.9)');
    g.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.22);
    ctx.bezierCurveTo(x - s * 0.5, y - s * 0.30, x - s * 0.9, y - s * 0.12, x - s, y);
    ctx.bezierCurveTo(x - s * 0.9, y + s * 0.12, x - s * 0.5, y + s * 0.30, x, y + s * 0.22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,160,0.95)';
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.10);
    ctx.bezierCurveTo(x - s * 0.35, y - s * 0.14, x - s * 0.55, y - s * 0.05, x - s * 0.6, y);
    ctx.bezierCurveTo(x - s * 0.55, y + s * 0.05, x - s * 0.35, y + s * 0.14, x, y + s * 0.10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // F1 single-seater side profile, compact — the 12 garage cards.
  // Baseline at (x, y), width w, facing right. Same visual language
  // as drawCarSideGT (long nose, halo, shark fin, big wings, open
  // wheels) compressed into a 0.26w height budget so it fits the card.
  // opts: {spoiler}
  function drawCarSide(ctx, x, y, w, color, opts) {
    opts = opts || {};
    var h = w * 0.26, dark = shade(color, 0.55), light = shade(color, 1.28);
    ctx.save();
    softShadow(ctx, x + w / 2, y + 1, w * 0.92, h * 0.14, 0.35);
    var wr = w * 0.105, wy = y - wr;
    var rearX = x + w * 0.26, frontX = x + w * 0.82;
    // Rear wing: 2 elements + endplates (skip if spoiler false).
    if (opts.spoiler !== false) {
      ctx.fillStyle = '#14161c';
      ctx.fillRect(x + w * 0.015, y - h * 0.98, w * 0.014, h * 0.60);
      ctx.fillRect(x + w * 0.155, y - h * 0.98, w * 0.014, h * 0.60);
      ctx.fillRect(x + w * 0.005, y - h * 0.98, w * 0.185, h * 0.10);
      ctx.fillRect(x + w * 0.005, y - h * 0.82, w * 0.185, h * 0.10);
      ctx.fillStyle = color;
      ctx.fillRect(x + w * 0.005, y - h * 0.98, w * 0.185, Math.max(1, h * 0.03));
    }
    // Body spine: long thin nose -> monocoque -> engine cover -> tail.
    function traceBody() {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.985, y - h * 0.30);
      ctx.bezierCurveTo(x + w * 0.90, y - h * 0.44, x + w * 0.78, y - h * 0.50, x + w * 0.68, y - h * 0.52);
      ctx.bezierCurveTo(x + w * 0.52, y - h * 0.54, x + w * 0.32, y - h * 0.55, x + w * 0.18, y - h * 0.52);
      ctx.lineTo(x + w * 0.04, y - h * 0.48);
      ctx.lineTo(x + w * 0.02, y - h * 0.30);
      ctx.lineTo(x + w * 0.05, y - h * 0.10);
      ctx.lineTo(x + w * 0.95, y - h * 0.08);
      ctx.closePath();
    }
    var g = ctx.createLinearGradient(x, y - h, x, y);
    g.addColorStop(0, light); g.addColorStop(0.45, color); g.addColorStop(1, dark);
    ctx.fillStyle = g;
    traceBody(); ctx.fill();
    // Gloss clipped to the body.
    ctx.save();
    traceBody(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y - h * 0.52, w, h * 0.08);
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.fillRect(x, y - h * 0.14, w, h * 0.14);
    ctx.restore();
    // Shark fin: thin blade from the cockpit sweeping back to the wing.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.60, y - h * 0.62);
    ctx.bezierCurveTo(x + w * 0.45, y - h * 0.58, x + w * 0.30, y - h * 0.54, x + w * 0.17, y - h * 0.52);
    ctx.lineTo(x + w * 0.17, y - h * 0.44);
    ctx.bezierCurveTo(x + w * 0.32, y - h * 0.48, x + w * 0.46, y - h * 0.50, x + w * 0.60, y - h * 0.50);
    ctx.closePath(); ctx.fill();
    // Spine stripe (before the halo, so the halo paints over it).
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(1, w * 0.012);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.97, y - h * 0.36);
    ctx.bezierCurveTo(x + w * 0.80, y - h * 0.48, x + w * 0.60, y - h * 0.52, x + w * 0.40, y - h * 0.52);
    ctx.stroke();
    // Halo + helmet.
    ctx.strokeStyle = '#14161c';
    ctx.lineWidth = Math.max(1.5, w * 0.016); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x + w * 0.60, y - h * 0.52, w * 0.045, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f4ead3';
    ctx.beginPath(); ctx.arc(x + w * 0.60, y - h * 0.50, w * 0.022, 0, Math.PI * 2); ctx.fill();
    // Sidepod intake.
    ctx.fillStyle = 'rgba(8,10,14,0.85)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.66, y - h * 0.36);
    ctx.lineTo(x + w * 0.74, y - h * 0.34);
    ctx.lineTo(x + w * 0.73, y - h * 0.14);
    ctx.lineTo(x + w * 0.66, y - h * 0.16);
    ctx.closePath(); ctx.fill();
    // Front wing: mainplane + flap + endplate, ahead of the nose tip.
    ctx.fillStyle = '#14161c';
    ctx.fillRect(x + w * 0.90, y - h * 0.22, w * 0.105, h * 0.07);
    ctx.fillRect(x + w * 0.93, y - h * 0.34, w * 0.075, h * 0.07);
    ctx.fillRect(x + w * 0.99, y - h * 0.40, w * 0.012, h * 0.36);
    // Diffuser + rain light at the tail.
    ctx.fillStyle = '#0c0d10';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.02, y - h * 0.14);
    ctx.lineTo(x + w * 0.10, y - h * 0.12);
    ctx.lineTo(x + w * 0.10, y - h * 0.02);
    ctx.lineTo(x + w * 0.02, y - h * 0.02);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff2e2e';
    ctx.fillRect(x + w * 0.035, y - h * 0.26, w * 0.02, h * 0.06);
    // Open wheels with rims.
    drawWheel(ctx, rearX, wy, wr);
    drawWheel(ctx, frontX, wy, wr);
    ctx.restore();
  }

  // F1 single-seater REAR view (race hero + rivals, chase cam).
  // Baseline (x, y), width w. Wide multi-element rear wing on a
  // swan-neck strut, halo + helmet over a narrow engine cover, huge
  // exposed rear tyres at the edges, floor + diffuser with strakes,
  // central exhaust + rain light. opts: {plate, stripe, wing, flame}
  function drawCarRear(ctx, x, y, w, color, opts) {
    opts = opts || {};
    var h = w * 0.44, dark = shade(color, 0.5), light = shade(color, 1.3);
    ctx.save();
    softShadow(ctx, x + w / 2, y + 3, w * 1.0, h * 0.13, 0.45);
    softShadow(ctx, x + w * 0.07, y + 2, w * 0.16, h * 0.10, 0.5);
    softShadow(ctx, x + w * 0.93, y + 2, w * 0.16, h * 0.10, 0.5);
    // Rear wing: 3 elements + tall endplates. Wing top sits at
    // -0.97h so rival labels (bottom at -0.42w-4) stay clear of it.
    if (opts.wing !== false) {
      ctx.fillStyle = '#101216';
      ctx.fillRect(x + w * 0.030, y - h * 0.97, w * 0.025, h * 0.25);
      ctx.fillRect(x + w * 0.945, y - h * 0.97, w * 0.025, h * 0.25);
      rr(ctx, x + w * 0.055, y - h * 0.955, w * 0.89, h * 0.055, 2); ctx.fill();
      rr(ctx, x + w * 0.055, y - h * 0.885, w * 0.89, h * 0.055, 2); ctx.fill();
      rr(ctx, x + w * 0.055, y - h * 0.815, w * 0.89, h * 0.065, 2); ctx.fill();
      // Colored leading edge on the DRS flap + light top edges.
      ctx.fillStyle = color;
      ctx.fillRect(x + w * 0.055, y - h * 0.955, w * 0.89, Math.max(1, h * 0.014));
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x + w * 0.055, y - h * 0.885, w * 0.89, Math.max(1, h * 0.010));
      ctx.fillRect(x + w * 0.055, y - h * 0.815, w * 0.89, Math.max(1, h * 0.010));
      // Red endplate tips + DRS pod.
      ctx.fillStyle = '#e5322d';
      ctx.fillRect(x + w * 0.030, y - h * 0.97, w * 0.025, Math.max(1.5, h * 0.03));
      ctx.fillRect(x + w * 0.945, y - h * 0.97, w * 0.025, Math.max(1.5, h * 0.03));
      ctx.fillStyle = '#101216';
      ctx.fillRect(x + w * 0.475, y - h * 0.96, w * 0.05, h * 0.06);
      // Swan-neck strut: wing underside -> engine cover top.
      ctx.beginPath();
      ctx.moveTo(x + w * 0.47, y - h * 0.75);
      ctx.lineTo(x + w * 0.53, y - h * 0.75);
      ctx.lineTo(x + w * 0.52, y - h * 0.68);
      ctx.lineTo(x + w * 0.48, y - h * 0.68);
      ctx.closePath(); ctx.fill();
      // Thin red LED strip along the main plane's bottom edge.
      ctx.fillStyle = '#ff1e1e';
      ctx.fillRect(x + w * 0.055, y - h * 0.755, w * 0.89, Math.max(1, h * 0.012));
    }
    // Engine cover: narrow tapered body, airbox intake on top.
    function traceCover() {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.44, y - h * 0.68);
      ctx.bezierCurveTo(x + w * 0.42, y - h * 0.45, x + w * 0.36, y - h * 0.22, x + w * 0.33, y - h * 0.06);
      ctx.lineTo(x + w * 0.67, y - h * 0.06);
      ctx.bezierCurveTo(x + w * 0.64, y - h * 0.22, x + w * 0.58, y - h * 0.45, x + w * 0.56, y - h * 0.68);
      ctx.closePath();
    }
    var g = ctx.createLinearGradient(x, y - h, x, y);
    g.addColorStop(0, light); g.addColorStop(0.5, color); g.addColorStop(1, dark);
    ctx.fillStyle = g;
    traceCover(); ctx.fill();
    // Volume: side sheen + lower valance shadow, clipped to the cover.
    ctx.save();
    traceCover(); ctx.clip();
    var sg = ctx.createLinearGradient(x, y - h, x + w, y);
    sg.addColorStop(0, 'rgba(255,255,255,0.16)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0.02)');
    sg.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = sg; ctx.fillRect(x, y - h, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x + w * 0.33, y - h * 0.10, w * 0.34, h * 0.10);
    ctx.restore();
    // Airbox intake (dark oval on top of the cover).
    ctx.fillStyle = 'rgba(8,12,20,0.95)';
    ctx.beginPath(); ctx.ellipse(x + w * 0.50, y - h * 0.64, w * 0.05, h * 0.045, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(x + w * 0.50, y - h * 0.655, w * 0.035, h * 0.02, 0, 0, Math.PI * 2); ctx.fill();
    // Sidepods: wide shapes flanking the cover, sloping to the floor.
    function sidepod(mirror) {
      var s = mirror ? -1 : 1, cx = x + w * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx + s * w * 0.16, y - h * 0.06);
      ctx.lineTo(cx + s * w * 0.30, y - h * 0.08);
      ctx.lineTo(cx + s * w * 0.34, y - h * 0.26);
      ctx.lineTo(cx + s * w * 0.24, y - h * 0.32);
      ctx.lineTo(cx + s * w * 0.15, y - h * 0.28);
      ctx.closePath();
    }
    var pg = ctx.createLinearGradient(x, y - h, x, y);
    pg.addColorStop(0, color); pg.addColorStop(1, dark);
    ctx.fillStyle = pg;
    sidepod(false); ctx.fill();
    sidepod(true); ctx.fill();
    ctx.fillStyle = 'rgba(8,10,14,0.85)';
    ctx.fillRect(x + w * 0.185, y - h * 0.30, w * 0.075, h * 0.045);
    ctx.fillRect(x + w * 0.74, y - h * 0.30, w * 0.075, h * 0.045);
    // Floor: dark band between the wheels, behind the diffuser.
    ctx.fillStyle = '#0c0d10';
    ctx.fillRect(x + w * 0.10, y - h * 0.10, w * 0.80, h * 0.08);
    // Diffuser + strakes + beam wing above it.
    ctx.fillStyle = '#101216';
    rr(ctx, x + w * 0.32, y - h * 0.16, w * 0.36, h * 0.15, 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (var f = 0; f < 5; f++) ctx.fillRect(x + w * (0.36 + f * 0.065), y - h * 0.15, Math.max(1, w * 0.006), h * 0.13);
    ctx.fillStyle = '#101216';
    ctx.fillRect(x + w * 0.30, y - h * 0.205, w * 0.40, h * 0.03);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x + w * 0.30, y - h * 0.205, w * 0.40, Math.max(1, h * 0.008));
    // Roof stripes on the engine cover (BEFORE halo/helmet, so the
    // halo arc and the helmet paint over them and read as themselves).
    if (opts.stripe) {
      ctx.fillStyle = opts.stripe;
      ctx.fillRect(x + w * 0.465, y - h * 0.68, w * 0.016, h * 0.48);
      ctx.fillRect(x + w * 0.519, y - h * 0.68, w * 0.016, h * 0.48);
    }
    // Halo: arc over the cockpit + helmet inside it.
    ctx.strokeStyle = '#14161c';
    ctx.lineWidth = Math.max(1.5, w * 0.038); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x + w * 0.50, y - h * 0.48, w * 0.08, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = Math.max(1, w * 0.008);
    ctx.beginPath();
    ctx.arc(x + w * 0.50, y - h * 0.48, w * 0.08, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Gold helmet (white read as part of the stripes; gold reads as a
    // helmet at a glance) + dark visor.
    ctx.fillStyle = '#f2b705';
    ctx.beginPath(); ctx.arc(x + w * 0.50, y - h * 0.52, w * 0.032, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d1b2e';
    ctx.beginPath(); ctx.ellipse(x + w * 0.50, y - h * 0.52, w * 0.026, h * 0.02, 0, 0, Math.PI * 2); ctx.fill();
    // Exhaust: central pipe above the diffuser + overrun flames.
    ctx.fillStyle = '#9aa4ae';
    ctx.beginPath(); ctx.arc(x + w * 0.50, y - h * 0.24, w * 0.022, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101216';
    ctx.beginPath(); ctx.arc(x + w * 0.50, y - h * 0.24, w * 0.012, 0, Math.PI * 2); ctx.fill();
    if (opts.flame !== false && w >= 120) {
      // Flames lick down/back from the pipe (rear view: toward camera).
      ctx.fillStyle = 'rgba(255,122,26,0.9)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.482, y - h * 0.225);
      ctx.bezierCurveTo(x + w * 0.462, y - h * 0.15, x + w * 0.48, y - h * 0.10, x + w * 0.50, y - h * 0.085);
      ctx.bezierCurveTo(x + w * 0.52, y - h * 0.10, x + w * 0.538, y - h * 0.15, x + w * 0.518, y - h * 0.225);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,160,0.95)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.490, y - h * 0.22);
      ctx.bezierCurveTo(x + w * 0.482, y - h * 0.16, x + w * 0.490, y - h * 0.125, x + w * 0.50, y - h * 0.11);
      ctx.bezierCurveTo(x + w * 0.510, y - h * 0.125, x + w * 0.518, y - h * 0.16, x + w * 0.510, y - h * 0.22);
      ctx.closePath(); ctx.fill();
    }
    // Rain light (centre, above the diffuser).
    ctx.fillStyle = 'rgba(255,30,30,0.35)';
    ctx.fillRect(x + w * 0.478, y - h * 0.165, w * 0.044, h * 0.045);
    ctx.fillStyle = '#ff2e2e';
    ctx.fillRect(x + w * 0.485, y - h * 0.155, w * 0.03, h * 0.025);
    // Plate on the engine cover.
    if (opts.plate && w >= 70) {
      ctx.fillStyle = '#101216';
      rr(ctx, x + w * 0.40, y - h * 0.38, w * 0.20, h * 0.13, 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold ' + Math.max(9, Math.round(h * 0.085)) + 'px Arial';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(opts.plate, x + w * 0.50, y - h * 0.315);
    }
    // Rear wheels: huge exposed tyres at the edges, rimmed, spoked.
    function rearWheel(cx) {
      var wt = w * 0.13, wh = h * 0.68;
      var wg = ctx.createLinearGradient(cx - wt / 2, y, cx + wt / 2, y);
      wg.addColorStop(0, '#000000');
      wg.addColorStop(0.5, '#1c1e22');
      wg.addColorStop(1, '#000000');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(cx, y - wh / 2, wt / 2, wh / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath(); ctx.ellipse(cx, y - wh / 2, wt * 0.30, wh * 0.32, 0, 0, Math.PI * 2); ctx.fill();
      if (w >= 90) {
        ctx.strokeStyle = '#5a6068'; ctx.lineWidth = Math.max(1, w * 0.004);
        for (var s = 0; s < 5; s++) {
          var a = -Math.PI / 2 + s * Math.PI * 2 / 5;
          ctx.beginPath();
          ctx.moveTo(cx, y - wh / 2);
          ctx.lineTo(cx + Math.cos(a) * wt * 0.28, y - wh / 2 + Math.sin(a) * wh * 0.30);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#101216';
      ctx.beginPath(); ctx.arc(cx, y - wh / 2, Math.max(1.5, w * 0.007), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2b705';
      ctx.beginPath(); ctx.arc(cx, y - wh / 2, Math.max(1, w * 0.004), 0, Math.PI * 2); ctx.fill();
    }
    rearWheel(x + w * 0.07);
    rearWheel(x + w * 0.93);
    ctx.restore();
  }

  // F1 single-seater REAR view, v4 (Melbourne build target, 2026-12-03
  // fix pass). A bright red engine cover with a BLACK CENTRE SPINE,
  // a big BLACK rear wing spanning the full width with TALL DESCENDING
  // endplates carrying large white script on BOTH faces, WIDE rear
  // tyres flanking the tail as broad rounded rubber tori with a lit
  // crown (4-layer build: sidewall ring, mid-grey crown band, shoulder
  // highlight arc, contact-patch occlusion), T-cam on top of the
  // airbox, halo over a helmet seen FROM BEHIND (gold dome with a dark
  // rear seam, no visor, no face), beam wing + diffuser with 5
  // countable fins + twin exhausts + rain light. Local box 400x248;
  // baseline y=248 is the tyre contact patch. The wing, the tyres and
  // the halo are the three loudest shapes, in that order.
  // opts: {plate ('NAME / 27'), stripe, wing, flame}
  function drawCarRear2(ctx, x, y, w, color, opts) {
    opts = opts || {};
    var u = w / 400;
    var dark = shade(color, 0.5), light = shade(color, 1.32);
    var num = '', name = '';
    if (opts.plate) {
      var parts = String(opts.plate).split(' / ');
      name = parts[0] || ''; num = parts[1] || '';
    }
    ctx.save();
    ctx.translate(x, y - 248 * u);
    ctx.scale(u, u);
    // ---- Contact shadows: long floor shadow (lightened so the
    // diffuser is not drowned) + one under each tyre.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(200, 243, 165, 8, 0, 0, Math.PI * 2); ctx.fill();
    softShadow(ctx, 40, 246, 72, 9, 0.5);
    softShadow(ctx, 360, 246, 72, 9, 0.5);

    // ---- REAR WING v5 round 2 (2026-12-03, syahrul: smaller AGAIN +
    // lower): a gently arched black band (never a flat rectangle — the
    // top and bottom edges bow 6 px), three slats separated by VALUE
    // (near-black slots, brighter slats, a near-white 2 px top
    // rim-line) so the wing survives at 256 px, tall endplates that
    // DESCEND beside the tyres (y16..80) so the wing, the cover and
    // the tail read as ONE rear volume, not a sign on sticks.
    // SMALLER than round 1: band 264 wide (was 300) x 30 tall (was
    // 36), endplates 20 wide (was 22); whole wing 8 local px LOWER
    // (backing top y22, was y14) so it sits closer to the deck.
    // Wing span local x68..332; endplates x48..68 / x332..352.
    var WING_X0 = 68, WING_X1 = 332;
    function wingBand(y0, y1, fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(WING_X0, y0);
      ctx.quadraticCurveTo(200, y0 - 6, WING_X1, y0);
      ctx.lineTo(WING_X1, y1);
      ctx.quadraticCurveTo(200, y1 - 6, WING_X0, y1);
      ctx.closePath(); ctx.fill();
    }
    function wingRim(y0, style) {
      ctx.strokeStyle = style || 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(WING_X0, y0);
      ctx.quadraticCurveTo(200, y0 - 6, WING_X1, y0);
      ctx.stroke();
    }
    if (opts.wing !== false) {
      // Backing panel behind the slats: NEAR-BLACK, so the slots
      // between slats read as separations by value, not by a 1 px line.
      wingBand(22, 52, '#0a0b0e');
      // Top flap (lightest) + coloured leading edge + near-white rim.
      wingBand(24, 30, '#787f8d');
      wingBand(24, 27, color);
      wingRim(24, '#f4f6f8');
      // Main plane + team script (bigger: 15 px, band widened 33..41).
      wingBand(33, 41, '#4c5361');
      wingRim(33);
      if (name && w >= 200) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = 'italic bold 15px Arial';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(name, 200, 37);
      }
      // Lower element + red LED strip along its bottom edge.
      wingBand(44, 49, '#262a31');
      wingRim(44);
      wingBand(50, 52, '#ff1e1e');
      // Endplates: 20 wide (was 22) and TALL (y16..80) — they descend
      // beside the tyres and bracket the cover, so the wing is part
      // of the rear volume. Light outer edge + red tabs.
      ctx.fillStyle = '#101216';
      ctx.fillRect(48, 16, 20, 64);
      ctx.fillRect(332, 16, 20, 64);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(48, 16, 1.5, 64);
      ctx.fillRect(350.5, 16, 1.5, 64);
      ctx.fillStyle = '#e5322d';
      ctx.fillRect(48, 16, 20, 4);
      ctx.fillRect(332, 16, 20, 4);
      // Vertical script, 18 px: the max that fits a 20-wide plate.
      if (name && w >= 200) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = 'italic bold 18px Arial';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.save();
        ctx.translate(58, 48); ctx.rotate(-Math.PI / 2);
        ctx.fillText(name, 0, 0);
        ctx.restore();
        ctx.save();
        ctx.translate(342, 48); ctx.rotate(-Math.PI / 2);
        ctx.fillText(name, 0, 0);
        ctx.restore();
      }
      // DRS pod.
      ctx.fillStyle = '#101216';
      ctx.fillRect(192, 16, 16, 6);
      // Struts: wing underside -> engine cover top.
      ctx.fillStyle = '#101216';
      ctx.fillRect(184, 52, 10, 26);
      ctx.fillRect(206, 52, 10, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(184, 52, 1.5, 26);
      ctx.fillRect(206, 52, 1.5, 26);
    }

    // ---- ENGINE COVER: narrow tapered body with a 3-band value ramp
    // (light top -> body colour -> 0.82 mid -> dark valance), side
    // sheen, so the mid body is never one flat red expanse.
    function traceCover() {
      ctx.beginPath();
      ctx.moveTo(176, 78);
      ctx.bezierCurveTo(172, 112, 158, 152, 150, 196);
      ctx.lineTo(250, 196);
      ctx.bezierCurveTo(242, 152, 228, 112, 224, 78);
      ctx.closePath();
    }
    var cg = ctx.createLinearGradient(0, 78, 0, 196);
    cg.addColorStop(0, light); cg.addColorStop(0.35, color);
    cg.addColorStop(0.7, shade(color, 0.82)); cg.addColorStop(1, dark);
    ctx.fillStyle = cg;
    traceCover(); ctx.fill();
    ctx.save();
    traceCover(); ctx.clip();
    var cs = ctx.createLinearGradient(150, 0, 250, 0);
    cs.addColorStop(0, 'rgba(255,255,255,0.16)');
    cs.addColorStop(0.5, 'rgba(255,255,255,0.02)');
    cs.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = cs; ctx.fillRect(150, 78, 100, 118);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(150, 178, 100, 18);
    ctx.restore();
    // BLACK CENTRE SPINE down the middle of the red cover (the
    // Melbourne car's loudest cover feature): a tapered black band
    // from the airbox to the diffuser, with a thin light edge.
    ctx.fillStyle = '#0b0c0f';
    ctx.beginPath();
    ctx.moveTo(190, 80);
    ctx.lineTo(210, 80);
    ctx.lineTo(216, 196);
    ctx.lineTo(184, 196);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(190, 80); ctx.lineTo(184, 196); ctx.stroke();
    // Twin white stripes flanking the spine (upper cover only, so they
    // stay clear of the number).
    if (opts.stripe) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(178, 80, 4, 48);
      ctx.fillRect(218, 80, 4, 48);
    }

    // ---- T-CAM (on the airbox, between the struts) + AIRBOX intake
    // on top of the cover.
    ctx.fillStyle = '#101216';
    ctx.fillRect(190, 58, 20, 6);
    ctx.fillRect(197, 64, 6, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(200, 61, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(8,12,20,0.95)';
    ctx.beginPath(); ctx.ellipse(200, 76, 19, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(200, 73, 13, 3.5, 0, 0, Math.PI * 2); ctx.fill();

    // ---- SIDEPODS: wide shapes flanking the cover, sloping to the
    // floor, with a cooling-exit slot on each rear face.
    function sidepod(mirror) {
      var s = mirror ? -1 : 1, cx = 200;
      ctx.beginPath();
      ctx.moveTo(cx + s * 50, 196);
      ctx.lineTo(cx + s * 52, 150);
      ctx.lineTo(cx + s * 62, 130);
      ctx.lineTo(cx + s * 84, 136);
      ctx.lineTo(cx + s * 92, 196);
      ctx.closePath();
    }
    var pg = ctx.createLinearGradient(0, 130, 0, 196);
    pg.addColorStop(0, color); pg.addColorStop(1, dark);
    ctx.fillStyle = pg;
    sidepod(false); ctx.fill();
    sidepod(true); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(112, 132, 26, 2);
    ctx.fillRect(262, 132, 26, 2);
    ctx.fillStyle = 'rgba(8,10,14,0.85)';
    ctx.fillRect(114, 158, 28, 10);
    ctx.fillRect(258, 158, 28, 10);

    // ---- FLOOR: dark band between the wheels.
    ctx.fillStyle = '#0c0d10';
    ctx.fillRect(62, 196, 276, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(62, 196, 276, 1.5);

    // ---- WISHBONES: upper + lower arms from the gearbox out to each
    // wheel's inner face, with a light top edge so they read on the
    // dark floor. The ends disappear behind the wide tyres.
    function arm(x0, y0, x1, y1) {
      ctx.strokeStyle = '#14161c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x0, y0 - 2); ctx.lineTo(x1, y1 - 2); ctx.stroke();
    }
    arm(182, 150, 66, 170); arm(182, 182, 66, 198);
    arm(218, 150, 334, 170); arm(218, 182, 334, 198);

    // ---- BEAM WING above the diffuser + DIFFUSER with 5 COUNTABLE
    // fins: a lighter panel with a light outline, five bright vertical
    // fins with a dark edge each, rain light on the bottom edge.
    ctx.fillStyle = '#101216';
    ctx.fillRect(142, 180, 116, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(142, 180, 116, 1.5);
    ctx.fillStyle = '#1b1e24';
    rr(ctx, 148, 200, 104, 38, 3); ctx.fill();
    ctx.strokeStyle = '#3a4048'; ctx.lineWidth = 1.5;
    rr(ctx, 148, 200, 104, 38, 3); ctx.stroke();
    [162, 178, 194, 210, 226].forEach(function (fx) {
      ctx.fillStyle = '#d5dae0';
      ctx.fillRect(fx, 204, 2, 26);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(fx + 2, 204, 1, 26);
    });

    // ---- TWIN EXHAUSTS (grey pipes, dark bores) + overrun flames
    // licking down + RAIN LIGHT on the diffuser's bottom edge.
    ctx.fillStyle = '#9aa4ae';
    ctx.beginPath(); ctx.arc(183, 199, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(217, 199, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101216';
    ctx.beginPath(); ctx.arc(183, 199, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(217, 199, 4, 0, Math.PI * 2); ctx.fill();
    if (opts.flame !== false && w >= 120) {
      [183, 217].forEach(function (ex) {
        ctx.fillStyle = 'rgba(255,122,26,0.9)';
        ctx.beginPath();
        ctx.moveTo(ex - 5, 202);
        ctx.bezierCurveTo(ex - 7, 210, ex - 3, 216, ex, 218);
        ctx.bezierCurveTo(ex + 3, 216, ex + 7, 210, ex + 5, 202);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,240,160,0.95)';
        ctx.beginPath();
        ctx.moveTo(ex - 2.5, 202);
        ctx.bezierCurveTo(ex - 3.5, 208, ex - 1.5, 212, ex, 213);
        ctx.bezierCurveTo(ex + 1.5, 212, ex + 3.5, 208, ex + 2.5, 202);
        ctx.closePath(); ctx.fill();
      });
    }
    ctx.fillStyle = '#ff2e2e';
    ctx.fillRect(194, 231, 12, 6);
    ctx.fillStyle = '#ff8a8a';
    ctx.fillRect(197, 232, 6, 4);

    // ---- COCKPIT: headrest + gold helmet seen FROM BEHIND (a solid
    // gold dome with a dark rear seam — no visor, no face) + halo arc
    // TIGHT around the helmet.
    ctx.fillStyle = '#0d1017';
    rr(ctx, 182, 116, 36, 18, 6); ctx.fill();
    ctx.fillStyle = '#f2b705';
    ctx.beginPath(); ctx.arc(200, 113, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(198.5, 101, 3, 24);
    ctx.fillRect(194, 122, 12, 5);
    ctx.strokeStyle = '#14161c';
    ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(200, 116, 26, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(200, 116, 26, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // ---- NUMBER on the black spine (white on black, like the
    // reference's wing text).
    if (num && w >= 70) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px Arial';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(num, 200, 146);
    }

    // ---- REAR WHEELS v5: huge exposed tyres at the edges — BROAD
    // DARK TREAD masses seen from directly behind, built as ROUNDED
    // RUBBER TORI with a lit crown, not flat black rectangles:
    // (1) near-black sidewall ring at the outer edge, (2) a mid-grey
    // crown band across the top ~35-45% of the tread face, (3) a
    // brighter 3-4 px shoulder highlight arc following the crown
    // curve, (4) a contact-patch occlusion where the tread meets the
    // road shadow. SMALLER than v4 (2026-12-03 car fix): 86 wide
    // (was 96) x 136 tall (was 152), centre lowered to cy=176 so the
    // tread still meets the road (bottom 244, baseline 248).
    // Tread-block NOTCHES step the shoulder silhouette (not just
    // horizontal grooves), and a thin rim-lip highlight arc
    // with a gold centre-lock nut is glimpsed on the inner face. The
    // rim is edge-on from this angle: NO spoke face — spokes are a
    // side view, not a rear view.
    function rearWheel2(cx) {
      var wt = 86, wh = 136, cy = 176;
      // (1) Outer silhouette: near-black sidewall ring at the edge.
      ctx.fillStyle = '#050506';
      rr(ctx, cx - wt / 2, cy - wh / 2, wt, wh, 18); ctx.fill();
      // (2) Tread face: vertical gradient with a mid-grey crown band
      // across the top ~35-45% of the face, falling to near-black.
      var tg = ctx.createLinearGradient(0, cy - wh / 2, 0, cy + wh / 2);
      tg.addColorStop(0, '#45484d');
      tg.addColorStop(0.25, '#26282c');
      tg.addColorStop(0.45, '#16181b');
      tg.addColorStop(1, '#050506');
      ctx.fillStyle = tg;
      rr(ctx, cx - wt / 2 + 4, cy - wh / 2 + 3, wt - 8, wh - 6, 15); ctx.fill();
      // (3) Shoulder highlight arc: a brighter 3-4 px arc following
      // the crown curve across the top of the tread face.
      ctx.strokeStyle = 'rgba(255,255,255,0.30)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx - wt / 2 + 12, cy - wh / 2 + 10);
      ctx.quadraticCurveTo(cx, cy - wh / 2 - 2, cx + wt / 2 - 12, cy - wh / 2 + 10);
      ctx.stroke();
      // Tread-block notches stepping the shoulder silhouette: small
      // lighter blocks straddling both outer edges at intervals, so
      // the tyre edge reads as wrapped tread blocks, not a smooth slab.
      [-56, -28, 0, 28, 56].forEach(function (dy) {
        ctx.fillStyle = '#3a3d42';
        ctx.fillRect(cx - wt / 2 - 2, cy + dy - 4, 6, 8);
        ctx.fillRect(cx + wt / 2 - 4, cy + dy - 4, 6, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(cx - wt / 2 - 2, cy + dy - 4, 6, 1.5);
        ctx.fillRect(cx + wt / 2 - 4, cy + dy - 4, 6, 1.5);
      });
      // Horizontal tread grooves (kept, following the crown).
      [-30, 6, 42].forEach(function (dy) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(cx - wt / 2 + 8, cy + dy - 1, wt - 16, 2);
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.fillRect(cx - wt / 2 + 8, cy + dy + 1, wt - 16, 1);
      });
      // (4) Contact-patch occlusion: a dark wedge where the tread
      // meets the road shadow, so the tyre sits ON the asphalt.
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      rr(ctx, cx - wt / 2 + 6, cy + wh / 2 - 15, wt - 12, 13, 5); ctx.fill();
      // Rim glimpsed on the inner face only: dark disc, thin rim-lip
      // highlight arc, gold centre-lock nut.
      var ix = cx < 200 ? cx + 30 : cx - 30;
      ctx.fillStyle = '#101216';
      ctx.beginPath(); ctx.ellipse(ix, cy + 10, 10, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6a7078';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(ix, cy + 10, 10, 20, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(ix, cy + 10, 10, 20, 0, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.fillStyle = '#f2b705';
      ctx.beginPath(); ctx.arc(ix, cy + 10, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    rearWheel2(40);
    rearWheel2(360);
    ctx.restore();
  }

  // F1 single-seater 3/4 FRONT-SIDE view (race shot re-stage).
  // Baseline (x, y), width w. The car comes out of Sluice Hook toward
  // the viewer, following the road's left bend, so the nose points
  // lower-right and the tail sits up-left on the road. Front wing +
  // long nose + open front wheels + halo + helmet + sidepod + shark fin
  // + rear wing are all visible at an angle. Local box 400x232; total
  // height 0.58w. The ground is a plane, not a line, in this view:
  // each wheel's contact sits at its own height (near-front lowest).
  // opts: {plate ('NAME / 27'), stripe, wing, flame}
  function drawCarFront34(ctx, x, y, w, color, opts) {
    opts = opts || {};
    var u = w / 400;
    var dark = shade(color, 0.5), light = shade(color, 1.32);
    var num = '', name = '';
    if (opts.plate) {
      var parts = String(opts.plate).split(' / ');
      name = parts[0] || ''; num = parts[1] || '';
    }
    if (opts.num) num = opts.num;
    ctx.save();
    ctx.translate(x, y - 232 * u);
    ctx.scale(u, u);
    // ---- Contact shadows: long floor shadow along the axis + one
    // under each wheel.
    ctx.save();
    ctx.translate(195, 212);
    ctx.rotate(-0.36);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(0, 0, 180, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    softShadow(ctx, 185, 210, 60, 10, 0.5);   // near front wheel
    softShadow(ctx, 305, 200, 44, 8, 0.5);    // far front wheel
    softShadow(ctx, 60, 168, 52, 8, 0.5);     // near rear wheel
    softShadow(ctx, 172, 174, 40, 7, 0.45);   // far rear wheel

    // ---- REAR WING (tail, upper-left): ONE solid device — a dark
    // backing panel with 3 thin slats stacked vertically on it (value
    // steps, not 3 separate bars), endplates that reach down to the
    // body top edge so the wing sits ON the tail, not above it.
    if (opts.wing !== false) {
      ctx.fillStyle = '#101216';
      ctx.beginPath();
      ctx.moveTo(40, 40); ctx.lineTo(130, 68); ctx.lineTo(134, 88); ctx.lineTo(44, 60);
      ctx.closePath(); ctx.fill();
      // Top slat (lightest) + thick colored leading edge.
      ctx.fillStyle = '#3a3f4a';
      ctx.beginPath();
      ctx.moveTo(42, 42); ctx.lineTo(128, 70); ctx.lineTo(130, 76); ctx.lineTo(44, 48);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(42, 42); ctx.lineTo(128, 70); ctx.stroke();
      // Middle slat.
      ctx.fillStyle = '#23262e';
      ctx.beginPath();
      ctx.moveTo(42, 49); ctx.lineTo(128, 77); ctx.lineTo(130, 83); ctx.lineTo(44, 55);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(42, 49); ctx.lineTo(128, 77); ctx.stroke();
      // Bottom slat + white highlight on its top edge.
      ctx.fillStyle = '#101216';
      ctx.beginPath();
      ctx.moveTo(42, 56); ctx.lineTo(128, 84); ctx.lineTo(130, 90); ctx.lineTo(44, 62);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(42, 56); ctx.lineTo(128, 84); ctx.stroke();
      // Endplates (short, spanning only the slats) + red top tabs +
      // light outer edge so they do not read as a black tower.
      ctx.fillStyle = '#101216';
      ctx.beginPath();
      ctx.moveTo(38, 40); ctx.lineTo(48, 44); ctx.lineTo(50, 60); ctx.lineTo(40, 56);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(124, 68); ctx.lineTo(134, 72); ctx.lineTo(136, 88); ctx.lineTo(126, 84);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e5322d';
      ctx.fillRect(38, 40, 10, 5);
      ctx.fillRect(124, 68, 10, 5);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(38, 40); ctx.lineTo(40, 56); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(134, 72); ctx.lineTo(136, 88); ctx.stroke();
      // DRS pod.
      ctx.fillStyle = '#101216';
      ctx.fillRect(78, 40, 12, 6);
    }

    // ---- Far rear wheel (behind the engine cover; only the bottom
    // arc peeks below the floor edge).
    drawWheel34(ctx, 172, 152, 19, w >= 70);
    // ---- Far front wheel (behind the nose; top towers above it,
    // bottom sits INTO the front wing so it is connected, not floating).
    drawWheel34(ctx, 305, 182, 20, w >= 70);

    // ---- BODY: monocoque + engine cover, nose lower-right, tail
    // upper-left. TALL cross-section (cockpit ~50 units, tail ~58)
    // so it reads as a substantial single-seater, not a plank.
    // 3-band value ramp: light top -> body colour -> darker mid ->
    // dark valance (no giant flat red expanse).
    function traceBody34() {
      ctx.beginPath();
      ctx.moveTo(330, 198); // nose tip
      ctx.bezierCurveTo(322, 186, 312, 176, 300, 168); // nose top
      ctx.bezierCurveTo(282, 158, 266, 152, 250, 146); // monocoque top
      ctx.bezierCurveTo(234, 140, 220, 132, 205, 124); // cockpit front
      ctx.bezierCurveTo(190, 118, 175, 112, 160, 108); // cover top
      ctx.bezierCurveTo(144, 104, 128, 98, 110, 92); // engine cover
      ctx.bezierCurveTo(96, 88, 80, 86, 70, 84); // tail top
      ctx.lineTo(74, 142); // tail face
      ctx.bezierCurveTo(96, 148, 118, 152, 140, 156); // floor edge
      ctx.bezierCurveTo(164, 160, 188, 166, 210, 174); // sidepod bottom
      ctx.bezierCurveTo(234, 180, 258, 186, 280, 190); // lower edge
      ctx.bezierCurveTo(296, 193, 310, 195, 322, 196); // nose bottom
      ctx.closePath();
    }
    var bg = ctx.createLinearGradient(0, 84, 0, 198);
    bg.addColorStop(0, light); bg.addColorStop(0.35, color);
    bg.addColorStop(0.7, shade(color, 0.82)); bg.addColorStop(1, dark);
    ctx.fillStyle = bg;
    traceBody34(); ctx.fill();
    // Volume: strong gloss band along the top + diagonal sheen +
    // dark valance along the bottom + nose underside shadow, all
    // clipped to the silhouette.
    ctx.save();
    traceBody34(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(250, 146); ctx.lineTo(300, 168); ctx.lineTo(300, 176); ctx.lineTo(250, 154);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(160, 108); ctx.lineTo(205, 124); ctx.lineTo(190, 152); ctx.lineTo(150, 138);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 180, 400, 20);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.moveTo(250, 160); ctx.lineTo(330, 198); ctx.lineTo(322, 202); ctx.lineTo(250, 168);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // Rim light along the top edge (nose -> cockpit -> cover).
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(330, 198);
    ctx.bezierCurveTo(322, 186, 312, 176, 300, 168);
    ctx.bezierCurveTo(282, 158, 266, 152, 250, 146);
    ctx.bezierCurveTo(234, 140, 220, 132, 205, 124);
    ctx.bezierCurveTo(190, 118, 175, 112, 160, 108);
    ctx.bezierCurveTo(144, 104, 128, 98, 110, 92);
    ctx.bezierCurveTo(96, 88, 80, 86, 70, 84);
    ctx.stroke();

    // ---- SHARK FIN: darker blade (it vanished in mid-red) from the
    // airbox sweeping to the wing, base ON the cover top edge.
    ctx.fillStyle = shade(color, 0.55);
    ctx.beginPath();
    ctx.moveTo(176, 110);
    ctx.lineTo(102, 88);
    ctx.lineTo(104, 68);
    ctx.bezierCurveTo(130, 82, 155, 90, 176, 96);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(104, 68);
    ctx.bezierCurveTo(130, 82, 155, 90, 176, 96);
    ctx.stroke();

    // ---- AIRBOX: small rounded intake above the engine cover,
    // clear of the cockpit so the two dark shapes do not merge.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(156, 114);
    ctx.bezierCurveTo(156, 104, 162, 99, 168, 99);
    ctx.bezierCurveTo(174, 99, 180, 104, 180, 112);
    ctx.lineTo(178, 118);
    ctx.lineTo(158, 118);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(8,12,20,0.95)';
    ctx.beginPath(); ctx.ellipse(168, 106, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();

    // ---- NOSE STRIPES (twin white lines along the nose top).
    if (opts.stripe !== false) {
      ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(326, 192);
      ctx.bezierCurveTo(300, 180, 276, 168, 254, 158);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(326, 198);
      ctx.bezierCurveTo(300, 186, 278, 174, 258, 164);
      ctx.stroke();
    }

    // ---- COCKPIT: flat dark slot IN the top edge + gold helmet +
    // halo arc TIGHT around the helmet (a loose halo + big opening
    // merged into a black blob in v2).
    ctx.fillStyle = 'rgba(8,12,20,0.95)';
    ctx.beginPath(); ctx.ellipse(200, 124, 14, 5, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2b705';
    ctx.beginPath(); ctx.arc(200, 116, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d1b2e';
    ctx.beginPath(); ctx.ellipse(200, 115, 6.5, 3.5, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#14161c';
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(200, 118, 14, 11, -0.3, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(200, 118, 14, 11, -0.3, Math.PI * 1.2, Math.PI * 1.7);
    ctx.stroke();

    // ---- SIDEPOD (near side): big intake below the cockpit.
    var spg = ctx.createLinearGradient(180, 140, 250, 180);
    spg.addColorStop(0, color); spg.addColorStop(1, dark);
    ctx.fillStyle = spg;
    ctx.beginPath();
    ctx.moveTo(184, 144);
    ctx.lineTo(248, 158);
    ctx.lineTo(242, 180);
    ctx.lineTo(188, 168);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(8,10,14,0.85)';
    ctx.beginPath();
    ctx.moveTo(184, 144);
    ctx.lineTo(202, 148);
    ctx.lineTo(198, 168);
    ctx.lineTo(188, 166);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(184, 144); ctx.lineTo(248, 158); ctx.stroke();
    // Car name on the sidepod (hero size only; clear of the wheel).
    if (name && w >= 200) {
      ctx.save();
      ctx.translate(226, 166);
      ctx.rotate(-0.25);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'italic bold 11px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(name, 0, 0);
      ctx.restore();
    }

    // ---- NUMBER ROUNDEL on the engine-cover flank.
    if (num && w >= 70) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(140, 126, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0d1b2e'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#0d1b2e';
      ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(num, 140, 127);
    }

    // ---- REAR-WING STRUTS (over the cover, landing on it).
    if (opts.wing !== false) {
      ctx.fillStyle = '#101216';
      ctx.beginPath();
      ctx.moveTo(80, 74); ctx.lineTo(88, 74); ctx.lineTo(88, 90); ctx.lineTo(80, 90);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(98, 72); ctx.lineTo(106, 72); ctx.lineTo(106, 88); ctx.lineTo(98, 88);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(80, 74, 2, 16);
      ctx.fillRect(98, 72, 2, 16);
    }

    // ---- FLOOR + DIFFUSER + EXHAUST + RAIN LIGHT at the tail.
    ctx.fillStyle = '#0c0d10';
    ctx.beginPath();
    ctx.moveTo(62, 132); ctx.lineTo(98, 138); ctx.lineTo(94, 148); ctx.lineTo(60, 142);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    [72, 80, 88].forEach(function (fx) { ctx.fillRect(fx, 134, 2, 10); });
    ctx.fillStyle = '#ff2e2e';
    ctx.fillRect(70, 126, 8, 4);
    ctx.fillStyle = '#9aa4ae';
    ctx.beginPath(); ctx.arc(84, 114, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101216';
    ctx.beginPath(); ctx.arc(84, 114, 2, 0, Math.PI * 2); ctx.fill();
    if (opts.flame !== false && w >= 120) {
      ctx.fillStyle = 'rgba(255,122,26,0.9)';
      ctx.beginPath();
      ctx.moveTo(82, 110);
      ctx.bezierCurveTo(74, 104, 66, 100, 60, 96);
      ctx.bezierCurveTo(68, 96, 76, 100, 84, 104);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,160,0.95)';
      ctx.beginPath();
      ctx.moveTo(82, 109);
      ctx.bezierCurveTo(76, 105, 70, 102, 66, 99);
      ctx.bezierCurveTo(71, 100, 77, 103, 82, 105);
      ctx.closePath(); ctx.fill();
    }

    // ---- FRONT WING (nose, lower-right): 3 THICK elements with
    // value steps, sitting right under the nose tip so the nose lands
    // on the wing instead of floating above it.
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath();
    ctx.moveTo(210, 214); ctx.lineTo(364, 184); ctx.lineTo(366, 190); ctx.lineTo(212, 220);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(210, 214); ctx.lineTo(364, 184); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.30)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(212, 220); ctx.lineTo(366, 190); ctx.stroke();
    ctx.fillStyle = '#262a33';
    ctx.beginPath();
    ctx.moveTo(213, 220); ctx.lineTo(367, 190); ctx.lineTo(369, 196); ctx.lineTo(215, 226);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(213, 220); ctx.lineTo(367, 190); ctx.stroke();
    ctx.fillStyle = '#101216';
    ctx.beginPath();
    ctx.moveTo(216, 226); ctx.lineTo(370, 196); ctx.lineTo(372, 202); ctx.lineTo(218, 232);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(216, 226); ctx.lineTo(370, 196); ctx.stroke();
    // Endplates.
    ctx.fillStyle = '#101216';
    ctx.beginPath();
    ctx.moveTo(204, 208); ctx.lineTo(216, 212); ctx.lineTo(220, 226); ctx.lineTo(208, 222);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(358, 178); ctx.lineTo(370, 182); ctx.lineTo(374, 196); ctx.lineTo(362, 192);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(204, 208, 12, 4);
    ctx.fillRect(358, 178, 12, 4);

    // ---- NEAR REAR WHEEL (beside the tail, behind the body edge).
    ctx.strokeStyle = '#14161c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(76, 122); ctx.lineTo(66, 140); ctx.stroke();
    drawWheel34(ctx, 66, 140, 24, w >= 70);

    // ---- NEAR FRONT WHEEL + suspension arms (in front of the
    // sidepod, overlapping its bottom edge by a full half-wheel).
    ctx.strokeStyle = '#14161c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(215, 168); ctx.lineTo(185, 178); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(250, 180); ctx.lineTo(185, 178); ctx.stroke();
    drawWheel34(ctx, 185, 178, 27, w >= 70);
    // Far front wheel suspension arm (over the nose flank).
    ctx.strokeStyle = '#14161c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(300, 180); ctx.lineTo(305, 176); ctx.stroke();
    ctx.restore();
  }

  // Angled F1 wheel for the 3/4 front view: the wheel face is an
  // ellipse tilted -0.24 rad (the axle direction in screen space).
  // Dark inner disc with a rim RING (not a filled light disc — the
  // filled disc read as a white "pill" from behind), spokes, gold
  // centre-lock nut, top highlight arc. r = tyre radius.
  function drawWheel34(ctx, x, y, r, detail) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.24);
    ctx.scale(0.82, 1);
    var tg = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r);
    tg.addColorStop(0, '#232529');
    tg.addColorStop(0.7, '#0c0c0f');
    tg.addColorStop(1, '#000000');
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = Math.max(1, r * 0.045);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.94, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    // Inner disc: DARK, with a thin light rim ring.
    ctx.fillStyle = '#17181d';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c8ccd2';
    ctx.lineWidth = Math.max(1, r * 0.06);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#101216';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.30, 0, Math.PI * 2); ctx.fill();
    if (detail) {
      ctx.strokeStyle = '#8a919c';
      ctx.lineWidth = Math.max(1, r * 0.07);
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * Math.PI * 2 + 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.30, Math.sin(a) * r * 0.30);
        ctx.lineTo(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#f2b705';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // F1 single-seater side profile (the cover hero, generalised):
  // baseline at (x, y), width w, facing right. Local box 516x216 —
  // ultra-low spine, long thin nose, huge multi-element front + rear
  // wings, open wheels, halo over the helmet, shark fin, diffuser +
  // exhaust flame. opts: {num, model, stripe}
  function drawCarSideGT(ctx, x, y, w, color, opts) {
    opts = opts || {};
    var u = w / 516;
    var dark = shade(color, 0.5), light = shade(color, 1.32);
    ctx.save();
    ctx.translate(x - 28 * u, y - 612 * u);
    ctx.scale(u, u);
    // Contact shadows: long floor shadow + one under each wheel.
    softShadow(ctx, 286, 606, 520, 16, 0.5);
    softShadow(ctx, 138, 606, 130, 12, 0.55);
    softShadow(ctx, 432, 606, 130, 12, 0.55);

    // ---- REAR WING (tail, left): 3 swept elements + one clean mount.
    // A solid dark backing panel sits behind the slats so the wing
    // reads as one bolted-on aero device, not a ladder. SMALLER than
    // round 1 (2026-12-03 car fix round 2): backing 68 wide (was 78)
    // x 48 tall (was 56), top y~442 (was 434) — the wing sits lower
    // and no longer towers over the engine cover. ONE central pylon
    // lands it on the engine cover (see REAR-WING MOUNT below): the
    // twin vertical plates + twin curved struts are gone, so there is
    // no doubled/overlapping mount geometry anywhere.
    ctx.fillStyle = '#101216';
    ctx.fillRect(46, 442, 68, 48);
    ctx.beginPath();
    ctx.moveTo(46, 448); ctx.lineTo(114, 444); ctx.lineTo(114, 456); ctx.lineTo(46, 460); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(46, 464); ctx.lineTo(114, 460); ctx.lineTo(114, 472); ctx.lineTo(46, 476); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(46, 479); ctx.lineTo(114, 475); ctx.lineTo(114, 486); ctx.lineTo(46, 489); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(46, 448); ctx.lineTo(114, 444); ctx.lineTo(114, 447); ctx.lineTo(46, 451); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(46, 462, 68, 2);
    ctx.fillRect(46, 477, 68, 2);
    ctx.fillStyle = '#101216';
    ctx.fillRect(73, 444, 14, 6);

    // ---- BODY SPINE: long thin nose -> monocoque -> engine cover.
    function bodyPath() {
      ctx.beginPath();
      ctx.moveTo(512, 546);
      ctx.bezierCurveTo(478, 530, 436, 510, 400, 500);
      ctx.bezierCurveTo(372, 493, 340, 490, 306, 492);
      ctx.bezierCurveTo(250, 496, 190, 504, 140, 514);
      ctx.bezierCurveTo(112, 519, 96, 524, 90, 532);
      ctx.bezierCurveTo(86, 546, 86, 560, 92, 572);
      ctx.lineTo(300, 578);
      ctx.bezierCurveTo(370, 576, 430, 568, 478, 560);
      ctx.bezierCurveTo(498, 556, 510, 550, 512, 546);
      ctx.closePath();
    }
    var bg = ctx.createLinearGradient(28, 428, 544, 600);
    bg.addColorStop(0, light); bg.addColorStop(0.45, color); bg.addColorStop(1, dark);
    ctx.fillStyle = bg;
    bodyPath(); ctx.fill();
    // Gloss + valance, clipped to the silhouette.
    ctx.save();
    bodyPath(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(340, 492); ctx.lineTo(500, 492);
    ctx.lineTo(500, 506); ctx.lineTo(340, 506);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(240, 496); ctx.lineTo(300, 496);
    ctx.lineTo(262, 578); ctx.lineTo(222, 578);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.fillRect(28, 560, 516, 20);
    ctx.restore();
    // Rim light along the nose/monocoque top edge.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(512, 546);
    ctx.bezierCurveTo(478, 530, 436, 510, 400, 500);
    ctx.bezierCurveTo(372, 493, 340, 490, 306, 492);
    ctx.stroke();

    // ---- AIRBOX: rounded intake above the engine cover.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(352, 462);
    ctx.bezierCurveTo(350, 442, 360, 430, 374, 428);
    ctx.bezierCurveTo(388, 428, 396, 440, 396, 456);
    ctx.lineTo(392, 466);
    ctx.lineTo(356, 468);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(8,12,20,0.95)';
    ctx.beginPath(); ctx.ellipse(374, 440, 12, 7, 0, 0, Math.PI * 2); ctx.fill();

    // ---- SHARK FIN: thin blade from the airbox sweeping to the wing.
    // A mid shade (not the darkest) so it separates from the halo and
    // airbox; tall enough to read as a blade, not a bump.
    ctx.fillStyle = shade(color, 0.72);
    ctx.beginPath();
    ctx.moveTo(358, 424);
    ctx.bezierCurveTo(300, 440, 220, 470, 150, 496);
    ctx.lineTo(146, 528);
    ctx.bezierCurveTo(220, 500, 300, 474, 352, 462);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(358, 424);
    ctx.bezierCurveTo(300, 440, 220, 470, 150, 496);
    ctx.lineTo(152, 502);
    ctx.bezierCurveTo(222, 474, 300, 444, 356, 428);
    ctx.closePath(); ctx.fill();

    // ---- STRIPES: twin lines along the nose + fin top edge.
    // (Before cockpit/helmet/halo, so they pass behind the driver.)
    if (opts.stripe !== false) {
      ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(508, 540);
      ctx.bezierCurveTo(460, 518, 420, 502, 384, 494);
      ctx.bezierCurveTo(340, 470, 280, 458, 220, 470);
      ctx.bezierCurveTo(190, 478, 168, 488, 152, 498);
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(508, 552);
      ctx.bezierCurveTo(460, 530, 420, 514, 384, 506);
      ctx.bezierCurveTo(340, 482, 280, 470, 220, 482);
      ctx.bezierCurveTo(190, 490, 168, 500, 152, 510);
      ctx.stroke();
    }

    // ---- COCKPIT: dark opening + driver helmet + halo.
    ctx.fillStyle = 'rgba(8,12,20,0.95)';
    ctx.beginPath();
    ctx.moveTo(306, 492);
    ctx.bezierCurveTo(320, 484, 350, 482, 368, 490);
    ctx.lineTo(362, 500);
    ctx.bezierCurveTo(345, 496, 322, 496, 308, 500);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4ead3';
    ctx.beginPath(); ctx.arc(338, 478, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d1b2e';
    ctx.beginPath(); ctx.ellipse(338, 476, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.fillRect(330, 466, 16, 3);
    ctx.strokeStyle = '#14161c';
    ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(372, 494);
    ctx.bezierCurveTo(368, 462, 352, 446, 336, 444);
    ctx.bezierCurveTo(318, 442, 304, 458, 302, 490);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(370, 490);
    ctx.bezierCurveTo(366, 462, 352, 450, 336, 448);
    ctx.stroke();

    // ---- SIDEPOD: big intake ahead of the cockpit + undercut.
    ctx.fillStyle = 'rgba(8,10,14,0.85)';
    ctx.beginPath();
    ctx.moveTo(372, 516);
    ctx.lineTo(404, 512);
    ctx.lineTo(398, 548);
    ctx.lineTo(368, 548);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(368, 552);
    ctx.lineTo(400, 550);
    ctx.lineTo(396, 556);
    ctx.lineTo(368, 558);
    ctx.closePath(); ctx.fill();

    // ---- FLOOR EDGE + DIFFUSER + EXHAUST + RAIN LIGHT.
    ctx.fillStyle = 'rgba(8,10,14,0.9)';
    ctx.fillRect(100, 574, 380, 5);
    ctx.fillStyle = '#0c0d10';
    ctx.beginPath();
    ctx.moveTo(34, 566); ctx.lineTo(96, 560); ctx.lineTo(96, 584); ctx.lineTo(34, 590); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(46, 564, 2, 22); ctx.fillRect(60, 562, 2, 22); ctx.fillRect(74, 561, 2, 22); ctx.fillRect(88, 560, 2, 22);
    ctx.fillStyle = '#9aa4ae';
    ctx.beginPath(); ctx.arc(88, 542, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101216';
    ctx.beginPath(); ctx.arc(88, 542, 3.5, 0, Math.PI * 2); ctx.fill();
    if (opts.flame !== false && w >= 140) flame(ctx, 82, 542, 26);
    ctx.fillStyle = '#ff2e2e';
    ctx.fillRect(80, 556, 10, 5);

    // ---- FRONT WING (nose, right): 3 elements + endplate.
    ctx.fillStyle = '#101216';
    ctx.beginPath();
    ctx.moveTo(470, 562); ctx.lineTo(556, 556); ctx.lineTo(556, 570); ctx.lineTo(470, 574); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(480, 546); ctx.lineTo(552, 540); ctx.lineTo(552, 552); ctx.lineTo(480, 558); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(492, 530); ctx.lineTo(548, 524); ctx.lineTo(548, 536); ctx.lineTo(492, 542); ctx.closePath(); ctx.fill();
    ctx.fillRect(546, 516, 10, 62);
    ctx.fillRect(540, 574, 18, 4);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(492, 530); ctx.lineTo(548, 524); ctx.lineTo(548, 528); ctx.lineTo(492, 534); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(480, 544, 72, 2);
    ctx.fillRect(470, 560, 86, 2);

    // ---- REAR-WING MOUNT (single pylon): ONE clean silhouette from
    // the wing's lower edge (y486, overlapping 4 px into the backing
    // so it reads attached) to the engine cover (y532). Replaces the
    // twin vertical plates + twin curved struts — no second line, no
    // overlap, no doubled geometry.
    ctx.fillStyle = '#101216';
    ctx.beginPath();
    ctx.moveTo(72, 486); ctx.lineTo(90, 486);
    ctx.bezierCurveTo(92, 502, 94, 516, 96, 532);
    ctx.lineTo(82, 532);
    ctx.bezierCurveTo(80, 516, 78, 502, 72, 486);
    ctx.closePath(); ctx.fill();

    // ---- NUMBER ROUNDEL on the engine-cover side + MODEL SCRIPT.
    if (opts.num) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(250, 542, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0d1b2e'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#0d1b2e';
      ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(opts.num, 250, 543);
    }
    if (opts.model) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'italic bold 12px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(opts.model, 296, 568);
    }

    // ---- OPEN WHEELS: big, rimmed, calipers; tops poke above the spine.
    // SMALLER than v4 (2026-12-03 car fix): r=48 (was 54), ~11% smaller.
    drawWheel(ctx, 138, 556, 48);
    drawWheel(ctx, 432, 556, 48);
    if (w >= 140) { caliper(ctx, 138, 556, 48); caliper(ctx, 432, 556, 48); }
    ctx.restore();
  }

  // Track minimap: outline + start flag. points = [[x,y]...] in box coords.
  function drawMinimap(ctx, points, opts) {
    opts = opts || {};
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = opts.border || '#0d1b2e';
    ctx.lineWidth = (opts.width || 5) + 3;
    ctx.beginPath();
    points.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = opts.color || '#ffffff';
    ctx.lineWidth = opts.width || 5;
    ctx.stroke();
    if (opts.dot) {
      ctx.fillStyle = opts.dotColor || '#e5322d';
      ctx.beginPath(); ctx.arc(opts.dot[0], opts.dot[1], 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    if (opts.flag) {
      var f = points[0];
      ctx.fillStyle = '#e5322d';
      ctx.beginPath();
      ctx.moveTo(f[0], f[1] - 2); ctx.lineTo(f[0] + 9, f[1] - 5); ctx.lineTo(f[0] + 9, f[1] + 1);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#0d1b2e'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(f[0], f[1] - 8); ctx.lineTo(f[0], f[1] + 3); ctx.stroke();
    }
    ctx.restore();
  }

  function starRow(ctx, cx, y, stars, max, size, color) {
    ctx.save();
    ctx.font = Math.round(size) + 'px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var s = '', i;
    for (i = 0; i < max; i++) s += i < stars ? '★' : '☆';
    ctx.fillStyle = color || '#f2b705';
    ctx.fillText(s, cx, y);
    ctx.restore();
  }

  function bar(ctx, x, y, w, h, frac, fill, bg) {
    ctx.fillStyle = bg || 'rgba(255,255,255,0.14)';
    rr(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = fill || '#2ea8ff';
    if (frac > 0.01) { rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill(); }
  }

  var api = { rr: rr, shade: shade, vgrad: vgrad, speckle: speckle, vignette: vignette,
    checkerRow: checkerRow, checkeredBand: checkeredBand, softShadow: softShadow,
    drawWheel: drawWheel, caliper: caliper, flame: flame,
    drawCarSide: drawCarSide, drawCarRear: drawCarRear, drawCarRear2: drawCarRear2, drawCarSideGT: drawCarSideGT,
    drawCarFront34: drawCarFront34,
    drawMinimap: drawMinimap, starRow: starRow, bar: bar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BBArt = api;
})(typeof window !== 'undefined' ? window : globalThis);

