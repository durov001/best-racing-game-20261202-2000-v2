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

  function drawWheel(ctx, x, y, r, rim) {
    ctx.save();
    ctx.fillStyle = '#0b0b0e';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rim || '#cfd6de';
    ctx.beginPath(); ctx.arc(x, y, r * 0.58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22242a';
    ctx.beginPath(); ctx.arc(x, y, r * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(1, r * 0.09);
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Side-view supercar, baseline at (x, y), width w. Facing right.
  // opts: {stripe, spoiler, plate, dark}
  function drawCarSide(ctx, x, y, w, color, opts) {
    opts = opts || {};
    var h = w * 0.30, dark = shade(color, 0.55), light = shade(color, 1.25);
    ctx.save();
    softShadow(ctx, x + w / 2, y + 2, w * 0.96, h * 0.16, 0.4);
    // Body silhouette — one bezier mass.
    var g = ctx.createLinearGradient(x, y - h, x, y);
    g.addColorStop(0, light); g.addColorStop(0.45, color); g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.02, y - h * 0.28);
    ctx.bezierCurveTo(x + w * 0.10, y - h * 0.42, x + w * 0.26, y - h * 0.48, x + w * 0.38, y - h * 0.72);
    ctx.bezierCurveTo(x + w * 0.46, y - h * 0.92, x + w * 0.58, y - h * 0.95, x + w * 0.68, y - h * 0.78);
    ctx.bezierCurveTo(x + w * 0.80, y - h * 0.60, x + w * 0.92, y - h * 0.55, x + w * 0.99, y - h * 0.42);
    ctx.bezierCurveTo(x + w * 1.00, y - h * 0.30, x + w * 0.99, y - h * 0.16, x + w * 0.97, y - h * 0.06);
    ctx.lineTo(x + w * 0.03, y - h * 0.06);
    ctx.bezierCurveTo(x + w * 0.00, y - h * 0.12, x + w * 0.00, y - h * 0.20, x + w * 0.02, y - h * 0.28);
    ctx.closePath();
    ctx.fill();
    // Glasshouse.
    ctx.fillStyle = 'rgba(10,18,32,0.92)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.40, y - h * 0.68);
    ctx.bezierCurveTo(x + w * 0.47, y - h * 0.84, x + w * 0.56, y - h * 0.86, x + w * 0.64, y - h * 0.72);
    ctx.lineTo(x + w * 0.60, y - h * 0.55);
    ctx.lineTo(x + w * 0.42, y - h * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.44, y - h * 0.68);
    ctx.lineTo(x + w * 0.52, y - h * 0.78);
    ctx.lineTo(x + w * 0.55, y - h * 0.66);
    ctx.closePath();
    ctx.fill();
    // Racing stripes: twin parallel stripes with a body-coloured gap.
    if (opts.stripe) {
      ctx.fillStyle = opts.stripe;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.455, y - h * 0.86);
      ctx.lineTo(x + w * 0.495, y - h * 0.86);
      ctx.lineTo(x + w * 0.488, y - h * 0.06);
      ctx.lineTo(x + w * 0.448, y - h * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + w * 0.525, y - h * 0.86);
      ctx.lineTo(x + w * 0.565, y - h * 0.86);
      ctx.lineTo(x + w * 0.558, y - h * 0.06);
      ctx.lineTo(x + w * 0.518, y - h * 0.06);
      ctx.closePath();
      ctx.fill();
    }
    // Side intake + skirt line.
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = Math.max(1, w * 0.012);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.62, y - h * 0.22);
    ctx.bezierCurveTo(x + w * 0.70, y - h * 0.30, x + w * 0.78, y - h * 0.28, x + w * 0.84, y - h * 0.18);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.08, y - h * 0.34);
    ctx.bezierCurveTo(x + w * 0.30, y - h * 0.44, x + w * 0.60, y - h * 0.44, x + w * 0.90, y - h * 0.38);
    ctx.stroke();
    // Headlight / taillight.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.ellipse(x + w * 0.94, y - h * 0.30, w * 0.03, h * 0.05, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff2a2a';
    ctx.fillRect(x + w * 0.005, y - h * 0.30, w * 0.02, h * 0.07);
    // Wheels.
    drawWheel(ctx, x + w * 0.24, y - h * 0.04, h * 0.30);
    drawWheel(ctx, x + w * 0.78, y - h * 0.04, h * 0.30);
    // Spoiler: a proper rear wing — blade with endplates on two struts
    // that reach down onto the rear deck (no floating T).
    if (opts.spoiler !== false) {
      ctx.fillStyle = '#14161c';
      // Struts (rear deck top is ~y-h*0.28; blade sits at y-h*0.52).
      ctx.fillRect(x + w * 0.015, y - h * 0.50, w * 0.028, h * 0.26);
      ctx.fillRect(x + w * 0.105, y - h * 0.50, w * 0.028, h * 0.26);
      // Blade.
      rr(ctx, x - w * 0.035, y - h * 0.56, w * 0.20, h * 0.055, 2);
      ctx.fill();
      // Endplates.
      ctx.fillRect(x - w * 0.035, y - h * 0.62, w * 0.014, h * 0.15);
      ctx.fillRect(x + w * 0.151, y - h * 0.62, w * 0.014, h * 0.15);
      // Blade top highlight.
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(x - w * 0.035, y - h * 0.56, w * 0.20, Math.max(1, h * 0.012));
    }
    ctx.restore();
  }

  // Rear 3/4 chase view (race hero + finish car). Baseline (x, y), width w.
  // opts: {plate, stripe, wing}
  function drawCarRear(ctx, x, y, w, color, opts) {
    opts = opts || {};
    var h = w * 0.42, dark = shade(color, 0.5), light = shade(color, 1.3);
    ctx.save();
    softShadow(ctx, x + w / 2, y + 3, w * 1.02, h * 0.14, 0.45);
    // Rear wing: sits on the deck, struts reaching the body.
    if (opts.wing !== false) {
      ctx.fillStyle = '#101216';
      rr(ctx, x + w * 0.04, y - h * 0.94, w * 0.92, h * 0.08, 3);
      ctx.fill();
      ctx.fillRect(x + w * 0.10, y - h * 0.90, w * 0.05, h * 0.16);
      ctx.fillRect(x + w * 0.85, y - h * 0.90, w * 0.05, h * 0.16);
      if (opts.detail) {
        // Gold leading edge + shadow under the blade, taller endplates.
        ctx.fillStyle = '#f2b705';
        ctx.fillRect(x + w * 0.04, y - h * 0.94, w * 0.92, Math.max(1.5, h * 0.016));
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(x + w * 0.06, y - h * 0.855, w * 0.88, Math.max(1.5, h * 0.02));
        ctx.fillStyle = '#101216';
        ctx.fillRect(x + w * 0.03, y - h * 0.99, w * 0.018, h * 0.17);
        ctx.fillRect(x + w * 0.952, y - h * 0.99, w * 0.018, h * 0.17);
        ctx.fillStyle = '#e5322d';
        ctx.fillRect(x + w * 0.03, y - h * 0.99, w * 0.018, Math.max(1.5, h * 0.035));
        ctx.fillRect(x + w * 0.952, y - h * 0.99, w * 0.018, Math.max(1.5, h * 0.035));
      }
    }
    // Body — wide rear mass with curved shoulders.
    function traceBody() {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.04, y - h * 0.10);
      ctx.bezierCurveTo(x + w * 0.02, y - h * 0.55, x + w * 0.14, y - h * 0.72, x + w * 0.30, y - h * 0.80);
      ctx.bezierCurveTo(x + w * 0.42, y - h * 0.94, x + w * 0.58, y - h * 0.94, x + w * 0.70, y - h * 0.80);
      ctx.bezierCurveTo(x + w * 0.86, y - h * 0.72, x + w * 0.98, y - h * 0.55, x + w * 0.96, y - h * 0.10);
      ctx.lineTo(x + w * 0.92, y);
      ctx.lineTo(x + w * 0.08, y);
      ctx.closePath();
    }
    var g = ctx.createLinearGradient(x, y - h, x, y);
    g.addColorStop(0, light); g.addColorStop(0.5, color); g.addColorStop(1, dark);
    ctx.fillStyle = g;
    traceBody(); ctx.fill();
    if (opts.detail) {
      // Gloss: side sheen + diagonal reflection + lower valance shadow,
      // all clipped to the body silhouette.
      ctx.save();
      traceBody(); ctx.clip();
      var sg2 = ctx.createLinearGradient(x, y - h, x + w, y);
      sg2.addColorStop(0, 'rgba(255,255,255,0.16)');
      sg2.addColorStop(0.35, 'rgba(255,255,255,0.02)');
      sg2.addColorStop(0.7, 'rgba(0,0,0,0.05)');
      sg2.addColorStop(1, 'rgba(0,0,0,0.16)');
      ctx.fillStyle = sg2; ctx.fillRect(x, y - h, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.13)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.18, y - h * 0.95);
      ctx.lineTo(x + w * 0.34, y - h * 0.95);
      ctx.lineTo(x + w * 0.12, y - h * 0.05);
      ctx.lineTo(x + w * 0.02, y - h * 0.05);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x + w * 0.08, y - h * 0.05, w * 0.84, h * 0.05);
      ctx.restore();
    }
    // Rear window.
    ctx.fillStyle = 'rgba(8,14,26,0.95)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.30, y - h * 0.74);
    ctx.bezierCurveTo(x + w * 0.42, y - h * 0.86, x + w * 0.58, y - h * 0.86, x + w * 0.70, y - h * 0.74);
    ctx.lineTo(x + w * 0.64, y - h * 0.58);
    ctx.lineTo(x + w * 0.36, y - h * 0.58);
    ctx.closePath();
    ctx.fill();
    if (opts.detail) {
      // Glass highlight streak on the rear window.
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.38, y - h * 0.80);
      ctx.lineTo(x + w * 0.46, y - h * 0.80);
      ctx.lineTo(x + w * 0.40, y - h * 0.60);
      ctx.lineTo(x + w * 0.34, y - h * 0.60);
      ctx.closePath(); ctx.fill();
      // Rear fender air intakes.
      ctx.fillStyle = 'rgba(8,10,14,0.85)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.05, y - h * 0.50);
      ctx.lineTo(x + w * 0.12, y - h * 0.50);
      ctx.lineTo(x + w * 0.11, y - h * 0.38);
      ctx.lineTo(x + w * 0.05, y - h * 0.38);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + w * 0.88, y - h * 0.50);
      ctx.lineTo(x + w * 0.95, y - h * 0.50);
      ctx.lineTo(x + w * 0.95, y - h * 0.38);
      ctx.lineTo(x + w * 0.89, y - h * 0.38);
      ctx.closePath(); ctx.fill();
    }
    // Roof stripes.
    if (opts.stripe) {
      ctx.fillStyle = opts.stripe;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.44, y - h * 0.88);
      ctx.lineTo(x + w * 0.50, y - h * 0.88);
      ctx.lineTo(x + w * 0.50, y - h * 0.10);
      ctx.lineTo(x + w * 0.44, y - h * 0.10);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + w * 0.53, y - h * 0.88);
      ctx.lineTo(x + w * 0.57, y - h * 0.88);
      ctx.lineTo(x + w * 0.57, y - h * 0.10);
      ctx.lineTo(x + w * 0.53, y - h * 0.10);
      ctx.closePath();
      ctx.fill();
    }
    // Taillight bar.
    if (opts.detail) {
      ctx.fillStyle = 'rgba(255,30,30,0.35)';
      rr(ctx, x + w * 0.08, y - h * 0.37, w * 0.84, h * 0.15, 5); ctx.fill();
    }
    ctx.fillStyle = '#ff1e1e';
    rr(ctx, x + w * 0.10, y - h * 0.34, w * 0.80, h * 0.09, 4);
    ctx.fill();
    if (opts.detail) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(x + w * 0.10, y - h * 0.34, w * 0.80, Math.max(1, h * 0.012));
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var i = 0; i < 5; i++) ctx.fillRect(x + w * (0.16 + i * 0.14), y - h * 0.315, w * 0.05, h * 0.04);
    // Diffuser + exhausts.
    ctx.fillStyle = '#0c0d10';
    rr(ctx, x + w * 0.12, y - h * 0.12, w * 0.76, h * 0.12, 3);
    ctx.fill();
    if (opts.detail) {
      // Diffuser fins + centre rain light.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x + w * 0.16, y - h * 0.115, Math.max(1, w * 0.008), h * 0.10);
      ctx.fillRect(x + w * 0.28, y - h * 0.115, Math.max(1, w * 0.008), h * 0.10);
      ctx.fillRect(x + w * 0.72, y - h * 0.115, Math.max(1, w * 0.008), h * 0.10);
      ctx.fillRect(x + w * 0.84, y - h * 0.115, Math.max(1, w * 0.008), h * 0.10);
      ctx.fillStyle = '#ff2e2e';
      ctx.fillRect(x + w * 0.485, y - h * 0.115, w * 0.03, h * 0.05);
    }
    ctx.fillStyle = '#9aa4ae';
    ctx.beginPath(); ctx.arc(x + w * 0.38, y - h * 0.06, h * 0.035, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w * 0.62, y - h * 0.06, h * 0.035, 0, Math.PI * 2); ctx.fill();
    // Plate.
    if (opts.plate) {
      ctx.fillStyle = '#101216';
      rr(ctx, x + w * 0.40, y - h * 0.30, w * 0.20, h * 0.13, 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold ' + Math.max(9, Math.round(h * 0.085)) + 'px Arial';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(opts.plate, x + w * 0.50, y - h * 0.235);
    }
    // Rear wheels peeking out.
    function rearWheel(cx) {
      ctx.fillStyle = '#0b0b0e';
      ctx.beginPath(); ctx.ellipse(cx, y - h * 0.08, w * 0.035, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      if (opts.detail) {
        ctx.fillStyle = '#c8ccd2';
        ctx.beginPath(); ctx.ellipse(cx, y - h * 0.08, w * 0.02, h * 0.10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5a6068'; ctx.lineWidth = Math.max(1, w * 0.004);
        for (var s = 0; s < 5; s++) {
          var a = -Math.PI / 2 + s * Math.PI * 2 / 5;
          ctx.beginPath();
          ctx.moveTo(cx, y - h * 0.08);
          ctx.lineTo(cx + Math.cos(a) * w * 0.019, y - h * 0.08 + Math.sin(a) * h * 0.095);
          ctx.stroke();
        }
        ctx.fillStyle = '#101216';
        ctx.beginPath(); ctx.arc(cx, y - h * 0.08, Math.max(1.5, w * 0.006), 0, Math.PI * 2); ctx.fill();
      }
    }
    rearWheel(x + w * 0.03);
    rearWheel(x + w * 0.97);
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
    drawWheel: drawWheel, drawCarSide: drawCarSide, drawCarRear: drawCarRear,
    drawMinimap: drawMinimap, starRow: starRow, bar: bar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BBArt = api;
})(typeof window !== 'undefined' ? window : globalThis);
