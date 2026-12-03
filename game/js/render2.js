// render2.js — race gameplay + finish/results rendering for BRINEBREAK.
// Pseudo-3D chase view drawn from live race state; finish is the poster
// scene (gantry, confetti, grandstand) beside the measured results panel.
(function (root) {
  'use strict';
  var D = root.BBData, A = root.BBArt, T = root.BBTrack, S = root.BBSim;
  var W = 1024, H = 640;
  var R = root.BBRender;
  var txt = R.txt;

  function seedRand(seed) {
    var s = seed;
    return function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }

  // ---------------- RACE ----------------
  function drawRace(ctx, game) {
    var race = game.race, p = race.player;
    var up = S.upcomingCorner(race);
    var bend = up ? (up.c.dir === 'LEFT' ? -1 : 1) * Math.min(1, 260 / Math.max(up.dist, 40)) : 0;
    var camLat = -p.lat * 60;
    drawSaltSky(ctx, bend);
    drawRoad(ctx, bend, camLat, race);
    drawRivals(ctx, race, bend, camLat);
    drawHero(ctx, race, camLat);
    drawRaceHUD(ctx, game, race, up);
  }

  function drawSaltSky(ctx, bend) {
    // Sky: pale teal to warm cream horizon (horizon raised so the
    // mounds + water hold the upper third).
    var g = ctx.createLinearGradient(0, 0, 0, 248);
    g.addColorStop(0, '#6fc3dd'); g.addColorStop(0.6, '#a8dcd8'); g.addColorStop(1, '#f2e3c2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 248);
    // Sun glow.
    var sg = ctx.createRadialGradient(830, 66, 8, 830, 66, 120);
    sg.addColorStop(0, 'rgba(255,250,220,0.9)'); sg.addColorStop(1, 'rgba(255,250,220,0)');
    ctx.fillStyle = sg; ctx.fillRect(700, 0, 324, 220);
    // Clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    cloud(ctx, 180, 60, 90); cloud(ctx, 640, 90, 120); cloud(ctx, 420, 44, 70);
    // Distant dunes — layered bezier silhouettes.
    ctx.fillStyle = '#d9a08e';
    ctx.beginPath(); ctx.moveTo(0, 238);
    ctx.bezierCurveTo(140, 178, 260, 198, 380, 226);
    ctx.bezierCurveTo(520, 188, 660, 218, 800, 202);
    ctx.bezierCurveTo(900, 192, 980, 214, 1024, 208);
    ctx.lineTo(1024, 250); ctx.lineTo(0, 250); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c98d7c';
    ctx.beginPath(); ctx.moveTo(0, 246);
    ctx.bezierCurveTo(200, 210, 420, 232, 620, 220);
    ctx.bezierCurveTo(800, 210, 940, 232, 1024, 224);
    ctx.lineTo(1024, 256); ctx.lineTo(0, 256); ctx.closePath(); ctx.fill();
    // Salt mounds — irregular pink-white forms with shading.
    mound(ctx, 120, 240, 120, 66, '#f2d7d7');
    mound(ctx, 260, 244, 90, 48, '#ecc9c9');
    mound(ctx, 760, 238, 130, 72, '#f2d7d7');
    mound(ctx, 920, 244, 100, 54, '#e8b9b9');
    // Turquoise water bands.
    var wg = ctx.createLinearGradient(0, 246, 0, 318);
    wg.addColorStop(0, '#7fd8d4'); wg.addColorStop(1, '#2ec4b6');
    ctx.fillStyle = wg; ctx.fillRect(0, 246, W, 74);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
    for (var i = 0; i < 2; i++) {
      ctx.beginPath(); ctx.moveTo(0, 264 + i * 22); ctx.lineTo(W, 260 + i * 22); ctx.stroke();
    }
    // Salt flats foreground band.
    ctx.fillStyle = '#efe3e0'; ctx.fillRect(0, 318, W, 40);
    A.speckle(ctx, 0, 318, W, 40, 200, '#c98d7c', 23);
  }

  function cloud(ctx, x, y, w) {
    // Shaded cloud: bright crown, soft blue-grey belly, never a flat oval.
    var g = ctx.createLinearGradient(x, y - 16, x, y + 14);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.80)');
    g.addColorStop(1, 'rgba(205,225,238,0.75)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.25, y - 6, w / 3, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(x - w * 0.25, y - 4, w / 3, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(x - w * 0.08, y - 7, w * 0.28, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function mound(ctx, x, baseY, w, h, color) {
    // Irregular shaded salt mound: lumpy bezier mass + a second lobe
    // and a shaded lee face, not a smooth triangle.
    var g = ctx.createLinearGradient(x - w / 2, baseY - h, x + w / 2, baseY);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, color); g.addColorStop(1, '#d99a9a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, baseY);
    ctx.bezierCurveTo(x - w * 0.42, baseY - h * 0.35, x - w * 0.38, baseY - h * 0.72, x - w * 0.18, baseY - h * 0.82);
    ctx.bezierCurveTo(x - w * 0.08, baseY - h * 1.02, x + w * 0.06, baseY - h * 0.96, x + w * 0.16, baseY - h * 0.78);
    ctx.bezierCurveTo(x + w * 0.30, baseY - h * 0.62, x + w * 0.44, baseY - h * 0.38, x + w / 2, baseY);
    ctx.closePath(); ctx.fill();
    // Second lobe on the shoulder.
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.10, baseY - h * 0.55);
    ctx.bezierCurveTo(x + w * 0.22, baseY - h * 0.85, x + w * 0.40, baseY - h * 0.72, x + w * 0.42, baseY - h * 0.38);
    ctx.bezierCurveTo(x + w * 0.32, baseY - h * 0.42, x + w * 0.20, baseY - h * 0.40, x + w * 0.10, baseY - h * 0.55);
    ctx.closePath(); ctx.fill();
    // Shaded lee face on the right flank.
    ctx.fillStyle = 'rgba(190,120,120,0.35)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.16, baseY - h * 0.78);
    ctx.bezierCurveTo(x + w * 0.30, baseY - h * 0.62, x + w * 0.44, baseY - h * 0.38, x + w / 2, baseY);
    ctx.lineTo(x + w * 0.22, baseY);
    ctx.bezierCurveTo(x + w * 0.26, baseY - h * 0.35, x + w * 0.20, baseY - h * 0.60, x + w * 0.16, baseY - h * 0.78);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - w * 0.2, baseY - h * 0.55); ctx.lineTo(x - w * 0.05, baseY - h * 0.2); ctx.stroke();
  }

  // Road centreline as a cubic bezier; width tapers toward the horizon.
  function roadPoint(bend, camLat, t) {
    var x0 = 512 + camLat, x3 = 512 + bend * 200 + camLat * 0.2;
    var x1 = 512 + bend * 50 + camLat * 0.7, x2 = 512 + bend * 150 + camLat * 0.4;
    var mt = 1 - t;
    var x = mt * mt * mt * x0 + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3;
    var y = mt * mt * mt * 660 + 3 * mt * mt * t * 520 + 3 * mt * t * t * 322 + t * t * t * 238;
    var wdt = 560 * Math.pow(1 - t, 1.6) + 10;
    return { x: x, y: y, w: wdt };
  }

  function drawRoad(ctx, bend, camLat, race) {
    var N = 26, i, a, b;
    // Asphalt ribbon — slate, not near-black navy.
    for (i = 0; i < N; i++) {
      var t0 = i / N, t1 = (i + 1) / N;
      a = roadPoint(bend, camLat, t0); b = roadPoint(bend, camLat, t1);
      ctx.fillStyle = i % 2 ? '#525c70' : '#495263';
      ctx.beginPath();
      ctx.moveTo(a.x - a.w / 2, a.y); ctx.lineTo(a.x + a.w / 2, a.y);
      ctx.lineTo(b.x + b.w / 2, b.y); ctx.lineTo(b.x - b.w / 2, b.y);
      ctx.closePath(); ctx.fill();
    }
    // Rubbered-in racing lines: two dark translucent bands either side
    // of the centreline, following the road curve.
    for (i = 0; i < N; i++) {
      var u0 = i / N, u1 = (i + 1) / N;
      a = roadPoint(bend, camLat, u0); b = roadPoint(bend, camLat, u1);
      ctx.fillStyle = 'rgba(18,22,32,0.30)';
      rubberBand(ctx, a, b, -0.20, 0.10);
      rubberBand(ctx, a, b, 0.10, 0.20);
    }
    // Pale salt shoulders outside the kerbs.
    for (i = 0; i < N; i++) {
      var v0 = i / N, v1 = (i + 1) / N;
      a = roadPoint(bend, camLat, v0); b = roadPoint(bend, camLat, v1);
      ctx.fillStyle = 'rgba(233,220,192,0.45)';
      shoulder(ctx, a, b, -1); shoulder(ctx, a, b, 1);
    }
    // Edge lines: red/white kerbs.
    for (i = 0; i < N; i++) {
      var w0 = i / N, w1 = (i + 1) / N;
      a = roadPoint(bend, camLat, w0); b = roadPoint(bend, camLat, w1);
      ctx.fillStyle = i % 2 ? '#e5322d' : '#f4ead3';
      kerb(ctx, a, b, -1); kerb(ctx, a, b, 1);
    }
    // Centre dashes.
    ctx.fillStyle = 'rgba(244,234,211,0.9)';
    for (i = 0; i < 12; i++) {
      var t = (i + (race.time % 1)) / 12;
      var pt = roadPoint(bend, camLat, t);
      var pt2 = roadPoint(bend, camLat, Math.min(1, t + 0.03));
      var dw = Math.max(2, pt.w * 0.02);
      ctx.beginPath();
      ctx.moveTo(pt.x - dw / 2, pt.y); ctx.lineTo(pt.x + dw / 2, pt.y);
      ctx.lineTo(pt2.x + dw / 2, pt2.y); ctx.lineTo(pt2.x - dw / 2, pt2.y);
      ctx.closePath(); ctx.fill();
    }
    // Gantry sign "SLUICE HOOK": a REAL gantry — sign spanning the road
    // on two tall posts that run down to the road edge with base blocks
    // and grounded shadows. Posts stand outside the racing line so the
    // sign sits well clear of the rival labels below it.
    var gp = roadPoint(bend, camLat, 0.55);
    var gw = gp.w * 1.6, gh = Math.max(16, gp.w * 0.18);
    var signTop = gp.y - gh - 78, signBot = signTop + gh;
    // Posts stand on the road shoulders (visible against the asphalt);
    // the sign overhangs them like a real gantry.
    var postL = gp.x - gp.w / 2 - 8, postR = gp.x + gp.w / 2;
    // Grounded shadows + base blocks at the post feet.
    A.softShadow(ctx, postL + 4, gp.y + 8, 26, 8, 0.5);
    A.softShadow(ctx, postR + 4, gp.y + 8, 26, 8, 0.5);
    ctx.fillStyle = '#d8d2c2';
    ctx.fillRect(postL - 3, gp.y + 2, 14, 8);
    ctx.fillRect(postR - 3, gp.y + 2, 14, 8);
    // Posts (dark with a light outer edge so they read on the asphalt).
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(postL, signBot, 8, gp.y + 2 - signBot);
    ctx.fillRect(postR, signBot, 8, gp.y + 2 - signBot);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(postL, signBot, 2, gp.y + 2 - signBot);
    ctx.fillRect(postR, signBot, 2, gp.y + 2 - signBot);
    // Crossbeam sign with red trim.
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(gp.x - gw / 2, signTop, gw, gh);
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(gp.x - gw / 2, signTop, gw, 3);
    ctx.fillRect(gp.x - gw / 2, signBot - 3, gw, 3);
    ctx.fillStyle = '#f4ead3';
    ctx.font = 'bold ' + Math.round(gh * 0.55) + 'px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SLUICE HOOK', gp.x, signTop + gh / 2);
    // Physical apex cue at the corner: "APEX 90" board + cone on the
    // inside (left) edge of the road, so the +250 mechanic is anchored
    // to the world, not only to the HUD.
    var ap = roadPoint(bend, camLat, 0.62);
    var ax = ap.x - ap.w / 2 - 46, ay = ap.y - 34;
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(ax + 22, ay + 16, 4, 22);
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(ax, ay, 48, 18);
    ctx.strokeStyle = '#0d1b2e'; ctx.lineWidth = 2;
    ctx.strokeRect(ax, ay, 48, 18);
    ctx.fillStyle = '#0d1b2e';
    ctx.font = 'bold 10px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('APEX 90', ax + 24, ay + 10);
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(ax + 52, ay + 38); ctx.lineTo(ax + 60, ay + 38); ctx.lineTo(ax + 56, ay + 20);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(ax + 53, ay + 28, 6, 4);
    // Chevrons on the road.
    ctx.strokeStyle = 'rgba(46,196,182,0.9)'; ctx.lineWidth = 5;
    var cp = roadPoint(bend, camLat, 0.42);
    ctx.beginPath(); ctx.moveTo(cp.x - 26, cp.y + 8); ctx.lineTo(cp.x, cp.y - 8); ctx.lineTo(cp.x + 26, cp.y + 8); ctx.stroke();
  }

  function rubberBand(ctx, a, b, f0, f1) {
    ctx.beginPath();
    ctx.moveTo(a.x + a.w * f0, a.y); ctx.lineTo(a.x + a.w * f1, a.y);
    ctx.lineTo(b.x + b.w * f1, b.y); ctx.lineTo(b.x + b.w * f0, b.y);
    ctx.closePath(); ctx.fill();
  }

  function shoulder(ctx, a, b, side) {
    var w0 = 8 * (a.w / 560) + 2, w1 = 8 * (b.w / 560) + 2;
    var k0 = 10 * (a.w / 560) + 2, k1 = 10 * (b.w / 560) + 2;
    ctx.beginPath();
    ctx.moveTo(a.x + side * (a.w / 2 + k0), a.y);
    ctx.lineTo(a.x + side * (a.w / 2 + k0 + w0), a.y);
    ctx.lineTo(b.x + side * (b.w / 2 + k1 + w1), b.y);
    ctx.lineTo(b.x + side * (b.w / 2 + k1), b.y);
    ctx.closePath(); ctx.fill();
  }

  function kerb(ctx, a, b, side) {
    var w0 = 10 * (a.w / 560) + 2, w1 = 10 * (b.w / 560) + 2;
    ctx.beginPath();
    ctx.moveTo(a.x + side * a.w / 2, a.y);
    ctx.lineTo(a.x + side * (a.w / 2 + w0), a.y);
    ctx.lineTo(b.x + side * (b.w / 2 + w1), b.y);
    ctx.lineTo(b.x + side * b.w / 2, b.y);
    ctx.closePath(); ctx.fill();
  }

  function drawRivals(ctx, race, bend, camLat) {
    // Rivals ahead, far to near so near ones paint over far ones.
    var list = [];
    var i, r, d, pd = (race.player.lap - 1) * race.track.len + race.player.s;
    for (i = 0; i < race.rivals.length; i++) {
      r = race.rivals[i];
      d = ((r.lap - 1) * race.track.len + r.s) - pd;
      if (d > 4 && d < 420) list.push({ r: r, d: d });
    }
    list.sort(function (a, b) { return b.d - a.d; });
    list.forEach(function (it) {
      // Rivals sit in the mid-frame band (compressed perspective, as in
      // the reference): near cars lower and a little bigger, far cars
      // higher and smaller — never at the very bottom with the hero car.
      var t = 0.28 + (it.d / 420) * 0.45;
      var pt = roadPoint(bend, camLat, t);
      var w = 175 - t * 130;
      var x = pt.x + it.r.lat * pt.w * 0.45 - w / 2;
      var y = pt.y + 4;
      A.drawCarRear(ctx, x, y, w, it.r.color, { plate: it.r.short + ' / ' + it.r.num, wing: true });
      // Floating label: name + gap + state.
      var gap = Math.round(it.d);
      ctx.font = 'bold 12px Arial';
      var label = it.r.short + '  #' + it.r.num + '  ' + gap + 'm';
      var lw = ctx.measureText(label).width + 16;
      ctx.fillStyle = 'rgba(13,27,46,0.88)';
      A.rr(ctx, x + w / 2 - lw / 2, y - w * 0.52 - 22, lw, 20, 4); ctx.fill();
      txt(ctx, label, x + w / 2, y - w * 0.52 - 8, 'bold 12px Arial', '#f4ead3', 'center');
    });
  }

  function drawHero(ctx, race, camLat) {
    var p = race.player;
    var w = 275, x = 512 - w / 2 + 105 + camLat * 0.3, y = 608;
    ctx.save();
    ctx.translate(x + w / 2, y);
    ctx.rotate(p.lat * 0.05);
    ctx.translate(-(x + w / 2), -y);
    A.drawCarRear(ctx, x, y, w, '#e5322d', { plate: 'TERN / 27', stripe: '#fff', wing: true });
    ctx.restore();
  }

  function drawRaceHUD(ctx, game, race, up) {
    var p = race.player;
    // Top bar.
    ctx.fillStyle = '#0d1b2e'; ctx.fillRect(0, 0, W, 36);
    ctx.fillStyle = '#e5322d'; ctx.fillRect(16, 12, 4, 12);
    txt(ctx, 'BRINEBREAK', 28, 24, 'italic 900 17px Arial', '#fff');
    txt(ctx, 'SALTWORKS  GRAND  PRIX', 150, 24, 'bold 12px Arial', '#8fa3bd');
    // Secondary counts line — true for THIS circuit (race.def).
    var rd = race.def || D.FLOOD;
    txt(ctx, '6 CARS · ' + rd.laps + ' LAPS · ' + rd.corners + ' CORNERS · APEX +250', 512, 24, 'bold 11px Arial', '#f2b705', 'center');
    txt(ctx, 'LOCAL TIMING   SOUND OFF   II', 1008, 24, 'bold 11px Arial', '#8fa3bd', 'right');
    // Top-left position card.
    ctx.fillStyle = '#f4ead3';
    A.rr(ctx, 16, 48, 148, 74, 4); ctx.fill();
    txt(ctx, 'POSITION', 28, 66, 'bold 10px Arial', '#5a6b84');
    txt(ctx, race.pos + '/6', 28, 100, '900 34px Arial', '#0d1b2e');
    txt(ctx, 'LAP', 96, 66, 'bold 10px Arial', '#5a6b84');
    txt(ctx, p.lap + '/' + race.laps, 96, 100, '900 34px Arial', '#0d1b2e');
    ctx.fillStyle = '#0d1b2e';
    A.rr(ctx, 16, 122, 148, 26, 4); ctx.fill();
    txt(ctx, 'RACE', 28, 140, 'bold 11px Arial', '#8fa3bd');
    txt(ctx, S.fmtTime(race.time), 152, 140, 'bold 14px Arial', '#fff', 'right');
    var nc = S.nextCar(race);
    ctx.fillStyle = '#16263f';
    A.rr(ctx, 16, 152, 148, 30, 4); ctx.fill();
    txt(ctx, 'NEXT CAR', 28, 165, 'bold 10px Arial', '#8fa3bd');
    txt(ctx, nc ? '#' + nc.num + ' ' + nc.short + '  ' + nc.gap + 'm' : '— CLEAR —', 28, 180, 'bold 13px Arial', '#fff');
    // Apex banner top-centre — ONE dominant race message: the mechanic,
    // its target speed, its reward. (Miss cost lives in PILOT BOOK.)
    var banner = up ? ('PILOT BOOK APEX · TARGET ' + up.c.apex + ' KM/H · NAIL +250 + BOOST') : 'PILOT BOOK APEX · FLAT OUT · NAIL +250 + BOOST';
    ctx.font = 'bold 13px Arial';
    var bw = ctx.measureText(banner).width + 28;
    ctx.fillStyle = '#f2b705';
    A.rr(ctx, 512 - bw / 2, 44, bw, 26, 13); ctx.fill();
    txt(ctx, banner, 512, 62, 'bold 13px Arial', '#0d1b2e', 'center');
    // Top-right minimap.
    var mp = { x: 848, y: 48, w: 160, h: 118 };
    ctx.fillStyle = 'rgba(13,27,46,0.92)';
    A.rr(ctx, mp.x, mp.y, mp.w, mp.h, 6); ctx.fill();
    txt(ctx, rd.num + '  ' + rd.name, mp.x + 10, mp.y + 18, 'bold 11px Arial', '#f4ead3');
    // Angular control-point outline (no spline smoothing).
    var pts = T.minimapControlPoints(race.track.def, mp.x + 14, mp.y + 26, mp.w - 28, 62);
    A.drawMinimap(ctx, pts, { width: 4 });
    var frac = ((p.s % race.track.len) + race.track.len) % race.track.len / race.track.len;
    var dot = T.pointOnPolyline(pts, frac);
    ctx.fillStyle = '#e5322d';
    ctx.beginPath(); ctx.arc(dot[0], dot[1], 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    var delta = null;
    if (up && race.splits && race.splits[up.c.name] && race.splits[up.c.name].length >= 2) {
      var sp = race.splits[up.c.name];
      delta = sp[sp.length - 1] - sp[sp.length - 2];
    } else if (typeof race.turnDelta === 'number') delta = race.turnDelta;
    txt(ctx, 'TURN vs L1   ' + (delta == null ? '--' : (delta >= 0 ? '+' : '') + delta.toFixed(2) + ' s'),
      mp.x + 10, mp.y + 106, 'bold 11px Arial', '#f4ead3');
    // Bottom-left speed.
    ctx.fillStyle = 'rgba(13,27,46,0.92)';
    A.rr(ctx, 16, 556, 168, 68, 6); ctx.fill();
    txt(ctx, '27 / TERN', 28, 574, 'bold 11px Arial', '#8fa3bd');
    txt(ctx, String(Math.round(S.kmh(p.speed))), 28, 616, 'italic 900 44px Arial', '#fff');
    txt(ctx, 'KM/H', 108, 616, 'bold 12px Arial', '#8fa3bd');
    txt(ctx, String(p.gear), 162, 606, '900 30px Arial', '#f2b705', 'center');
    // BRAKING chip.
    if (game.input.brake || race.autopilotBraking) {
      ctx.fillStyle = '#e5322d';
      A.rr(ctx, 512 - 52, 592, 104, 26, 4); ctx.fill();
      txt(ctx, 'BRAKING', 512, 610, 'bold 13px Arial', '#fff', 'center');
    }
    // Bottom-right PILOT BOOK.
    var pb = { x: 800, y: 540, w: 208, h: 84 };
    ctx.fillStyle = '#f4ead3';
    A.rr(ctx, pb.x, pb.y, pb.w, pb.h, 6); ctx.fill();
    ctx.fillStyle = '#0d1b2e';
    A.rr(ctx, pb.x, pb.y, pb.w, 20, 6); ctx.fill();
    ctx.fillStyle = '#0d1b2e'; ctx.fillRect(pb.x, pb.y + 10, pb.w, 10);
    txt(ctx, 'PILOT BOOK', pb.x + 10, pb.y + 14, 'bold 10px Arial', '#f4ead3');
    txt(ctx, up ? Math.round(up.dist) + ' m' : '—', pb.x + pb.w - 10, pb.y + 14, 'bold 10px Arial', '#f4ead3', 'right');
    if (up) {
      txt(ctx, up.c.dir + '  /  ' + up.c.apex + ' KM/H APEX', pb.x + 34, pb.y + 40, 'bold 12px Arial', '#0d1b2e');
      txt(ctx, '<', pb.x + 20, pb.y + 40, 'bold 16px Arial', '#0d1b2e');
      txt(ctx, up.c.name, pb.x + 34, pb.y + 62, 'bold 17px Arial', '#0d1b2e');
      txt(ctx, '>  TURN IN — MISS −0.8s', pb.x + 10, pb.y + 80, 'bold 11px Arial', '#5a6b84');
    } else {
      txt(ctx, 'FLAT OUT', pb.x + 34, pb.y + 52, 'bold 17px Arial', '#0d1b2e');
    }
    // Apex popup (recent event).
    var ev = race.events[race.events.length - 1];
    if (ev && race.time - ev.t < 2.2) {
      ctx.font = 'bold 18px Arial';
      var ew = ctx.measureText(ev.text).width + 30;
      ctx.fillStyle = ev.kind === 'apex' ? '#3ecf5a' : '#e5322d';
      A.rr(ctx, 512 - ew / 2, 84, ew, 32, 6); ctx.fill();
      txt(ctx, ev.text, 512, 106, 'bold 18px Arial', '#fff', 'center');
    }
    // Score chip.
    txt(ctx, 'SCORE ' + race.score.toLocaleString('en-US') + '  ·  APEX ' + race.apexNailed + ' NAILED / ' + race.apexMissed + ' MISSED',
      512, 636, 'bold 11px Arial', 'rgba(255,255,255,0.85)', 'center');
  }

  // ---------------- FINISH ----------------
  function drawFinish(ctx, game) {
    var res = game.results;
    var rows = res.rows;
    // Left scene: sky, grandstand, gantry, road, hero car, confetti.
    drawFinishScene(ctx, game);
    // Right results panel.
    var px = 572, pw = 436, py = 14, ph = 612;
    ctx.fillStyle = 'rgba(10,17,32,0.96)';
    A.rr(ctx, px, py, pw, ph, 10); ctx.fill();
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 2;
    A.rr(ctx, px, py, pw, ph, 10); ctx.stroke();
    R.goldBar(ctx, px + 4, py, pw - 8);
    // Header: drawn trophy cup in a gold ring.
    ctx.fillStyle = '#f2b705';
    ctx.beginPath(); ctx.arc(px + 34, py + 40, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d1b2e';
    ctx.beginPath();
    ctx.moveTo(px + 26, py + 32); ctx.lineTo(px + 42, py + 32); ctx.lineTo(px + 40, py + 42);
    ctx.lineTo(px + 37, py + 42); ctx.lineTo(px + 37, py + 47); ctx.lineTo(px + 31, py + 47);
    ctx.lineTo(px + 31, py + 42); ctx.lineTo(px + 28, py + 42);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(px + 30, py + 48, 8, 2);
    txt(ctx, rows[0].pos === 1 ? '1ST PLACE — CHECKERED FLAG' : 'FINISH — CHECKERED FLAG',
      px + 58, py + 46, 'bold 20px Arial', '#f2b705');
    txt(ctx, game.finishTrackName + ' · ' + game.finishCarName, px + 58, py + 66, 'bold 12px Arial', '#8fa3bd');
    txt(ctx, '3 LAPS · 6 DRIVERS · 12 APEXES NAILED · +3,000 PTS', px + 20, py + 88, 'bold 11px Arial', '#f2b705');
    // Stat boxes.
    var bx = px + 20, bw2 = (pw - 60) / 3;
    statBox(ctx, bx, py + 100, bw2, 62, 'TOTAL TIME', S.fmtTime(rows[0].total), '#fff');
    statBox(ctx, bx + bw2 + 10, py + 100, bw2, 62, 'BEST LAP', S.fmtTime(Math.min.apply(null, rows[0].laps)), '#3ecf5a');
    statBox(ctx, bx + 2 * (bw2 + 10), py + 100, bw2, 62, 'TOP SPEED', Math.round(rows[0].top) + ' KM/H', '#2ec4b6');
    // Lap times.
    var ly = py + 182;
    txt(ctx, 'L1', px + 20, ly + 14, 'bold 12px Arial', '#8fa3bd');
    txt(ctx, S.fmtTime(rows[0].laps[0]), px + 52, ly + 14, 'bold 14px Arial', '#fff');
    txt(ctx, 'L2', px + 190, ly + 14, 'bold 12px Arial', '#8fa3bd');
    txt(ctx, S.fmtTime(rows[0].laps[1]), px + 222, ly + 14, 'bold 14px Arial', '#fff');
    txt(ctx, 'L3', px + 328, ly + 14, 'bold 12px Arial', '#8fa3bd');
    txt(ctx, S.fmtTime(rows[0].laps[2]), px + 360, ly + 14, 'bold 14px Arial', '#3ecf5a');
    // Standings header.
    var sy = py + 214;
    txt(ctx, 'POS', px + 20, sy, 'bold 10px Arial', '#8fa3bd');
    txt(ctx, 'DRIVER', px + 62, sy, 'bold 10px Arial', '#8fa3bd');
    txt(ctx, 'MACHINE', px + 250, sy, 'bold 10px Arial', '#8fa3bd');
    txt(ctx, 'GAP', px + pw - 20, sy, 'bold 10px Arial', '#8fa3bd', 'right');
    var ry = sy + 12, i, r;
    for (i = 0; i < rows.length; i++) {
      r = rows[i];
      var rh = 52;
      if (r.isPlayer) {
        ctx.fillStyle = 'rgba(242,183,5,0.16)';
        A.rr(ctx, px + 12, ry, pw - 24, rh, 6); ctx.fill();
        ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 1.5;
        A.rr(ctx, px + 12, ry, pw - 24, rh, 6); ctx.stroke();
      }
      ctx.fillStyle = r.isPlayer ? '#f2b705' : (i % 2 ? '#e5322d' : '#2ec4b6');
      ctx.fillRect(px + 20, ry + 8, 4, 34);
      txt(ctx, String(r.pos), px + 36, ry + 32, '900 20px Arial', '#fff');
      txt(ctx, r.name, px + 62, ry + 26, 'bold 14px Arial', '#fff');
      txt(ctx, r.car, px + 250, ry + 26, 'bold 13px Arial', '#fff');
      txt(ctx, r.cls, px + 250, ry + 42, 'bold 10px Arial', '#8fa3bd');
      txt(ctx, r.isPlayer ? 'WINNER' : '+' + r.gap.toFixed(2) + 's', px + pw - 20, ry + 32, 'bold 13px Arial',
        r.isPlayer ? '#f2b705' : '#f4ead3', 'right');
      ry += rh + 4;
    }
    // Footer.
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    A.rr(ctx, px + 12, py + ph - 44, pw - 24, 32, 6); ctx.fill();
    txt(ctx, '[ENTER] NEXT TRACK  ·  [R] RACE AGAIN  ·  [G] GARAGE', px + pw / 2, py + ph - 23,
      'bold 12px Arial', '#f4ead3', 'center');
  }

  function statBox(ctx, x, y, w, h, label, value, color) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    A.rr(ctx, x, y, w, h, 6); ctx.fill();
    txt(ctx, label, x + 10, y + 18, 'bold 10px Arial', '#8fa3bd');
    txt(ctx, value, x + 10, y + 44, 'bold 19px Arial', color);
  }

  function drawFinishScene(ctx, game) {
    // Cover redesign round (2026-12-03): two new variants selectable
    // via ?cover=A / ?cover=B. No flag = the legacy scene, untouched.
    if (game.coverVariant === 'A') { drawFinishSceneA(ctx); return; }
    if (game.coverVariant === 'B') { drawFinishSceneB(ctx); return; }
    // Sky — only down to the horizon; below it is GROUND, not sky, so
    // nothing in the scene floats over empty sky.
    var g = ctx.createLinearGradient(0, 0, 0, 340);
    g.addColorStop(0, '#3f9be0'); g.addColorStop(0.6, '#8fd0ee'); g.addColorStop(1, '#dceef7');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 572, 340);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    cloud(ctx, 120, 60, 110); cloud(ctx, 380, 90, 140); cloud(ctx, 480, 40, 80);
    // Ground apron below the horizon.
    var gg = ctx.createLinearGradient(0, 330, 0, 640);
    gg.addColorStop(0, '#cfc8b6'); gg.addColorStop(1, '#a9a28c');
    ctx.fillStyle = gg; ctx.fillRect(0, 330, 572, 310);
    // Grass verge along the horizon — the tree line and the grandstand
    // both stand on this strip.
    var vg = ctx.createLinearGradient(0, 308, 0, 334);
    vg.addColorStop(0, '#7da95c'); vg.addColorStop(1, '#4a7a3a');
    ctx.fillStyle = vg; ctx.fillRect(0, 308, 572, 26);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 331, 572, 3);
    // Tree line — overlapping shaded bezier foliage canopies + trunks.
    var i, tx;
    for (i = 0; i < 14; i++) {
      tx = 300 + i * 20;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(tx + 10, 330, 12, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a3d24';
      ctx.fillRect(tx + 8, 312, 4, 18);
      var tg = ctx.createRadialGradient(tx + 10, 294, 2, tx + 10, 298, 16);
      tg.addColorStop(0, '#5cb877'); tg.addColorStop(0.6, '#2e7d46'); tg.addColorStop(1, '#1d5a30');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(tx - 2, 308);
      ctx.bezierCurveTo(tx - 4, 292, tx + 4, 282, tx + 10, 284);
      ctx.bezierCurveTo(tx + 18, 282, tx + 24, 292, tx + 22, 308);
      ctx.bezierCurveTo(tx + 14, 312, tx + 4, 312, tx - 2, 308);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.ellipse(tx + 6, 290, 5, 3, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grandstand (left): tiered seating with roof, columns, rails and
    // spectator speckle — extended rightward to fill the middle-left.
    var tiers = ['#e5322d', '#f2b705', '#2ec4b6', '#f4ead3', '#ff7a1a', '#3f9be0'];
    var crowdCols = ['#ffffff', '#f2b705', '#e5322d', '#2ec4b6', '#7b2ff7', '#ff7a1a', '#0d1b2e'];
    // Roof slab + columns.
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(0, 100, 310, 16);
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(0, 114, 310, 4);
    for (i = 0; i < 4; i++) {
      ctx.fillStyle = '#0d1b2e';
      ctx.fillRect(24 + i * 90, 118, 10, 24);
    }
    // Tiers: seat band + crowd speckle + rail + shadow, stepping in.
    for (i = 0; i < 6; i++) {
      var ty = 142 + i * 28, tw = 300 - i * 12;
      ctx.fillStyle = tiers[i];
      ctx.fillRect(0, ty, tw, 26);
      // Crowd speckle — deterministic dots on the upper half.
      var rnd = seedRand(1000 + i * 77);
      for (var k = 0; k < 26; k++) {
        ctx.fillStyle = crowdCols[Math.floor(rnd() * crowdCols.length)];
        ctx.fillRect(6 + rnd() * (tw - 14), ty + 4 + rnd() * 10, 4, 4);
      }
      // Rail line along the tier front.
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(0, ty + 20, tw, 2);
      // Shadow under the tier lip.
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, ty + 22, tw, 4);
    }
    // Concrete plinth + safety rail under the bottom tier: the stand
    // stands on the verge instead of hanging in the air.
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(0, 308, 240, 8);
    ctx.fillStyle = '#343b47';
    ctx.fillRect(0, 316, 240, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, 316, 240, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (i = 1; i < 4; i++) ctx.fillRect(i * 60, 316, 2, 16);
    // Road.
    var rg = ctx.createLinearGradient(0, 330, 0, 640);
    rg.addColorStop(0, '#4a5266'); rg.addColorStop(1, '#2c3340');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.moveTo(150, 330); ctx.lineTo(420, 330); ctx.lineTo(572, 640); ctx.lineTo(0, 640); ctx.closePath(); ctx.fill();
    // Asphalt sheen — diagonal light wash across the road.
    var sheen = ctx.createLinearGradient(150, 330, 572, 640);
    sheen.addColorStop(0, 'rgba(255,255,255,0.14)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.10)');
    ctx.fillStyle = sheen;
    ctx.beginPath(); ctx.moveTo(150, 330); ctx.lineTo(420, 330); ctx.lineTo(572, 640); ctx.lineTo(0, 640); ctx.closePath(); ctx.fill();
    // Kerb / edge lines along both road edges.
    ctx.strokeStyle = 'rgba(244,234,211,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(150, 330); ctx.lineTo(0, 640); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(420, 330); ctx.lineTo(572, 640); ctx.stroke();
    // Rubbered tyre marks curving down the road.
    ctx.strokeStyle = 'rgba(10,14,24,0.28)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(250, 340); ctx.bezierCurveTo(230, 440, 190, 540, 150, 640); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(330, 340); ctx.bezierCurveTo(340, 440, 380, 540, 420, 640); ctx.stroke();
    // Centre dashes (perspective).
    ctx.fillStyle = 'rgba(244,234,211,0.85)';
    for (i = 0; i < 6; i++) {
      var t = i / 6, y = 350 + t * t * 270, wdt = 3 + t * 9;
      ctx.fillRect(285 - wdt / 2, y, wdt, 8 + t * 22);
    }
    // FINISH LINE — checkered strip painted across the asphalt just
    // behind the hero car's rear bumper: the car has JUST crossed it.
    // The road ahead stays empty (the race is won) — no rival ahead.
    checkerStrip(ctx, 35.8, 566, 535.7, 566, 543.6, 582, 28.1, 582, 14, 2);
    // Finish gantry — posts standing on the asphalt beside the track at
    // the finish point, checkered band overhead above the hero car.
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(28, 406, 18, 160);
    ctx.fillRect(526, 406, 18, 160);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(30, 406, 3, 160); ctx.fillRect(528, 406, 3, 160);
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(24, 560, 26, 6); ctx.fillRect(522, 560, 26, 6);
    A.checkeredBand(ctx, 28, 380, 516, 26, 13);
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(28, 380, 516, 4); ctx.fillRect(28, 402, 516, 4);
    // Hero red GT car, big (360 wide ≈ 24% of frame height), crossing
    // the line, with a strong contact shadow grounding it.
    A.softShadow(ctx, 272, 566, 390, 20, 0.5);
    A.drawCarRear(ctx, 92, 562, 360, '#e5322d', { plate: '', stripe: '#fff', wing: true, detail: true });
    // Confetti — deterministic, directional: streaks falling diagonally
    // down-right, as if thrown from the grandstand.
    var rnd2 = seedRand(20261203);
    var cols = ['#e5322d', '#f2b705', '#2ec4b6', '#ff7a1a', '#7b2ff7', '#3ecf5a', '#ffffff'];
    for (i = 0; i < 130; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.save();
      ctx.translate(rnd2() * 572, rnd2() * 420);
      ctx.rotate(0.6 + (rnd2() - 0.5) * 0.35);
      ctx.fillRect(-5, -1.5, 10, 3);
      ctx.restore();
    }
    A.vignette(ctx, 572, 640, 0.18);
  }

  // ---- COVER REDESIGN helpers (2026-12-03) ----
  // 3-lobe bezier pine with trunk + contact shadow on the grass.
  function pine(ctx, x, baseY, h, seed) {
    var rnd = seedRand(seed || 7);
    x += (rnd() - 0.5) * 6;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, baseY + 2, h * 0.30, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(x - 2, baseY - h * 0.20, 4, h * 0.20);
    var cols = ['#1d5a30', '#2e7d46', '#5cb877'];
    var w = h * 0.66, i, ly, lw, lh;
    for (i = 0; i < 3; i++) {
      ly = baseY - h * 0.10 - i * h * 0.28;
      lw = w * (1 - i * 0.26);
      lh = h * 0.36;
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.moveTo(x - lw / 2, ly);
      ctx.bezierCurveTo(x - lw * 0.44, ly - lh * 0.55, x - lw * 0.20, ly - lh, x, ly - lh);
      ctx.bezierCurveTo(x + lw * 0.20, ly - lh, x + lw * 0.44, ly - lh * 0.55, x + lw / 2, ly);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.ellipse(x - w * 0.08, baseY - h * 0.78, w * 0.10, h * 0.05, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // One spectator: head circle + torso, for grandstand rows.
  function crowdPerson(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 2.5, y + 2, 5, 7);
  }

  // Elliptical wheel (3/4 view): tyre + rim + 5 spokes + hub.
  function wheelEllipse(ctx, cx, cy, rx, ry, tilt) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt || 0);
    ctx.fillStyle = '#0b0b0e';
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a6068'; ctx.lineWidth = 1.5;
    for (var s = 0; s < 5; s++) {
      var a = -Math.PI / 2 + s * Math.PI * 2 / 5;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * rx * 0.58, Math.sin(a) * ry * 0.58); ctx.stroke();
    }
    ctx.fillStyle = '#101216';
    ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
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

  // Low dark-green bezier bush framing a bottom corner (x = frame edge).
  function bush(ctx, x, baseY, w, h) {
    ctx.fillStyle = '#1d5a30';
    ctx.beginPath();
    if (x === 0) {
      ctx.moveTo(0, baseY);
      ctx.lineTo(0, baseY - h * 0.5);
      ctx.bezierCurveTo(w * 0.3, baseY - h, w * 0.7, baseY - h * 0.8, w, baseY - h * 0.3);
      ctx.lineTo(w, baseY);
    } else {
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY - h * 0.5);
      ctx.bezierCurveTo(x - w * 0.3, baseY - h, x - w * 0.7, baseY - h * 0.8, x - w, baseY - h * 0.3);
      ctx.lineTo(x - w, baseY);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    if (x === 0) ctx.ellipse(w * 0.35, baseY - h * 0.55, w * 0.2, h * 0.15, -0.3, 0, Math.PI * 2);
    else ctx.ellipse(x - w * 0.35, baseY - h * 0.55, w * 0.2, h * 0.15, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw a pre-built confetti piece list (deterministic, seeded by caller).
  function drawConfetti(ctx, pieces) {
    var cols = ['#e5322d', '#f2b705', '#2ec4b6', '#ff7a1a', '#7b2ff7', '#3ecf5a', '#ffffff'];
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      ctx.fillStyle = cols[i % cols.length];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
  }

  // Build a confetti list for a burst: 40% in the top third, the rest
  // falling from the burst origin, large pieces pushed below the car
  // (never on the car face, never past x=568 into the panel).
  function confettiList(ox, oy, n, seed, carBox, largeN) {
    var rnd = seedRand(seed);
    var out = [], i, band, a, rr, px, py, pw, ph, tries;
    function inCar(x, y) {
      return carBox && x > carBox[0] && x < carBox[1] && y > carBox[2] && y < carBox[3];
    }
    for (i = 0; i < n; i++) {
      band = rnd();
      if (band < 0.40) {
        px = 4 + rnd() * 564; py = 6 + rnd() * 210;
        pw = rnd() < 0.6 ? 4 : 7; ph = pw === 4 ? 2 : 3;
      } else if (band < 0.85) {
        tries = 0;
        do {
          a = rnd() * Math.PI * 2; rr = Math.pow(rnd(), 1.5) * 300;
          px = ox + Math.cos(a) * rr * 1.1;
          py = oy + Math.sin(a) * rr * 0.85 + rr * 0.2;
          tries++;
        } while (inCar(px, py) && tries < 3);
        pw = rnd() < 0.6 ? 4 : 7; ph = pw === 4 ? 2 : 3;
      } else {
        px = 4 + rnd() * 564; py = 500 + rnd() * 130;
        pw = 11; ph = 5;
        if (inCar(px, py)) py = 614 + rnd() * 22; // below the bumper, on the road
      }
      px = Math.max(4, Math.min(568, px));
      py = Math.max(4, Math.min(636, py));
      out.push({ x: px, y: py, w: pw, h: ph, rot: rnd() * Math.PI });
    }
    return out;
  }

  // The legacy cover's right-edge tree (tx=560). Its canopy spills past
  // x=572 under the results panel, whose fill is 4% transparent — so
  // this one tree is drawn with the legacy geometry to keep the panel
  // pixels byte-identical. It also reads as a roadside tree at the
  // frame's right edge, behind the gantry.
  function legacyEdgeTree(ctx) {
    var tx = 560;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(tx + 10, 330, 12, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(tx + 8, 312, 4, 18);
    var tg = ctx.createRadialGradient(tx + 10, 294, 2, tx + 10, 298, 16);
    tg.addColorStop(0, '#5cb877'); tg.addColorStop(0.6, '#2e7d46'); tg.addColorStop(1, '#1d5a30');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(tx - 2, 308);
    ctx.bezierCurveTo(tx - 4, 292, tx + 4, 282, tx + 10, 284);
    ctx.bezierCurveTo(tx + 18, 282, tx + 24, 292, tx + 22, 308);
    ctx.bezierCurveTo(tx + 14, 312, tx + 4, 312, tx - 2, 308);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(tx + 6, 290, 5, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legacy confetti pieces whose dashes spill past x=572 under the
  // panel (replayed from the legacy cover's seeded confetti — only the
  // three pieces that reach past the scene edge, so the panel stays
  // byte-identical).
  function legacyEdgeConfetti(ctx) {
    var pieces = [
      { x: 570.1309, y: 34.1931, rot: 0.5275, color: '#2ec4b6' },
      { x: 568.1943, y: 74.2810, rot: 0.5922, color: '#7b2ff7' },
      { x: 567.0211, y: 296.8880, rot: 0.5886, color: '#e5322d' }
    ];
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-5, -1.5, 10, 3);
      ctx.restore();
    }
  }

  // ---- VARIANT A car: rear-left 3/4 hero, 500x240 (x 36-536, y 372-612) ----
  function drawCarRear34(ctx) {
    function flankPath() {
      ctx.beginPath();
      ctx.moveTo(92, 458);
      ctx.lineTo(120, 392);
      ctx.lineTo(268, 384);
      ctx.bezierCurveTo(340, 396, 420, 420, 470, 446);
      ctx.bezierCurveTo(495, 458, 508, 462, 512, 470);
      ctx.lineTo(500, 540);
      ctx.bezierCurveTo(480, 556, 460, 560, 440, 560);
      ctx.lineTo(200, 566);
      ctx.lineTo(64, 606);
      ctx.closePath();
    }
    // Side flank: the big new volume (roof + shoulder + skirt).
    var fg = ctx.createLinearGradient(120, 384, 480, 600);
    fg.addColorStop(0, '#ff5a4d'); fg.addColorStop(0.45, '#e5322d'); fg.addColorStop(1, '#8f130f');
    ctx.fillStyle = fg;
    flankPath(); ctx.fill();
    ctx.save();
    flankPath(); ctx.clip();
    var sg = ctx.createLinearGradient(92, 384, 512, 470);
    sg.addColorStop(0, 'rgba(255,255,255,0.18)');
    sg.addColorStop(0.4, 'rgba(255,255,255,0.04)');
    sg.addColorStop(1, 'rgba(0,0,0,0.10)');
    ctx.fillStyle = sg; ctx.fillRect(60, 380, 460, 240);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.beginPath();
    ctx.moveTo(150, 390); ctx.lineTo(210, 390);
    ctx.lineTo(120, 560); ctx.lineTo(80, 560);
    ctx.closePath(); ctx.fill();
    // Door shut-line + side air intake.
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(300, 430); ctx.bezierCurveTo(312, 470, 322, 510, 330, 545); ctx.stroke();
    ctx.fillStyle = 'rgba(8,10,14,0.85)';
    ctx.beginPath();
    ctx.moveTo(300, 500); ctx.lineTo(340, 496);
    ctx.lineTo(332, 528); ctx.lineTo(296, 528);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // Side window (cabin) on the flank — the volume that breaks the red slab.
    ctx.fillStyle = '#08101c';
    ctx.beginPath();
    ctx.moveTo(295, 398); ctx.lineTo(420, 425); ctx.lineTo(432, 448); ctx.lineTo(300, 448);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(310, 402); ctx.lineTo(330, 404); ctx.lineTo(322, 446); ctx.lineTo(306, 446);
    ctx.closePath(); ctx.fill();
    // B-pillar.
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(358, 408, 6, 40);
    // Number roundel "27" on the flank.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(390, 490, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0d1b2e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#0d1b2e';
    ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('27', 390, 491);
    // Rear face: second plane, lighter at the top.
    var rg2 = ctx.createLinearGradient(92, 458, 268, 612);
    rg2.addColorStop(0, '#ff5a4d'); rg2.addColorStop(0.5, '#e5322d'); rg2.addColorStop(1, '#a11610');
    ctx.fillStyle = rg2;
    ctx.beginPath();
    ctx.moveTo(64, 606); ctx.lineTo(268, 612); ctx.lineTo(258, 470); ctx.lineTo(92, 458);
    ctx.closePath(); ctx.fill();
    // Rear-corner seam: the dark edge that separates the rear face plane
    // from the flank plane.
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(258, 470); ctx.lineTo(268, 612); ctx.stroke();
    // Rear glass with a highlight streak.
    ctx.fillStyle = '#08101c';
    ctx.beginPath();
    ctx.moveTo(120, 400); ctx.lineTo(240, 392); ctx.lineTo(228, 448); ctx.lineTo(132, 452);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(132, 404); ctx.lineTo(152, 402);
    ctx.lineTo(140, 448); ctx.lineTo(126, 449);
    ctx.closePath(); ctx.fill();
    // Twin white stripes, roof to bumper (over the glass, under the lights).
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(150, 392); ctx.lineTo(164, 392); ctx.lineTo(162, 606); ctx.lineTo(146, 606);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(172, 392); ctx.lineTo(180, 392); ctx.lineTo(180, 606); ctx.lineTo(170, 606);
    ctx.closePath(); ctx.fill();
    // Decklid shut-line: the one line that kills the dome look.
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(80, 498); ctx.bezierCurveTo(140, 502, 200, 503, 258, 500); ctx.stroke();
    // Taillight bar + glow + white top edge.
    ctx.fillStyle = 'rgba(255,30,30,0.35)';
    ctx.beginPath();
    ctx.moveTo(72, 512); ctx.lineTo(258, 518); ctx.lineTo(258, 538); ctx.lineTo(72, 532);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff1e1e';
    ctx.beginPath();
    ctx.moveTo(76, 516); ctx.lineTo(256, 522); ctx.lineTo(256, 534); ctx.lineTo(76, 528);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.moveTo(76, 516); ctx.lineTo(256, 522); ctx.lineTo(256, 524); ctx.lineTo(76, 518);
    ctx.closePath(); ctx.fill();
    // Diffuser + fins + rain light + exhausts. (The left exhaust from
    // the spec, (140,592), sits behind the rear-left corner wheel, which
    // is nearer the camera — so it is shifted to (158,593) to stay visible.)
    ctx.fillStyle = '#0c0d10';
    ctx.beginPath();
    ctx.moveTo(96, 576); ctx.lineTo(240, 580); ctx.lineTo(232, 606); ctx.lineTo(104, 606);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    [160, 185, 210, 232].forEach(function (fx) { ctx.fillRect(fx, 580, 2, 24); });
    ctx.fillStyle = '#ff2e2e';
    ctx.fillRect(168, 582, 10, 6);
    ctx.fillStyle = '#9aa4ae';
    ctx.beginPath(); ctx.arc(158, 593, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(196, 594, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101216';
    ctx.beginPath(); ctx.arc(158, 593, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(196, 594, 2.5, 0, Math.PI * 2); ctx.fill();
    // Wheels in arches (drawn over the body, as in the reference).
    wheelEllipse(ctx, 130, 566, 18, 33, 0);
    wheelEllipse(ctx, 440, 552, 16, 29, 0);
    // Arch lips: elliptical arcs hugging the tyres (spec radii 52/48
    // would float ~20 px above the tyre, so 46/42 are used instead).
    ctx.strokeStyle = '#8f130f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(130, 560, 28, 46, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(440, 545, 26, 42, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(130, 560, 24, 42, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(440, 545, 22, 38, 0, Math.PI, Math.PI * 2); ctx.stroke();
    // Headlight slash on the nose (anchors the front end).
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(494, 472); ctx.lineTo(510, 476); ctx.lineTo(507, 490); ctx.lineTo(492, 486);
    ctx.closePath(); ctx.fill();
    // Rear wing: bezier slab over the REAR FACE ONLY, struts touching
    // blade and decklid, endplates with red top tabs.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.moveTo(96, 375); ctx.lineTo(300, 367); ctx.lineTo(306, 383); ctx.lineTo(100, 391);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#101216';
    ctx.fillRect(139, 384, 12, 68);
    ctx.fillRect(259, 380, 12, 72);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(139, 384, 2, 68);
    ctx.fillRect(259, 380, 2, 72);
    ctx.fillStyle = '#101216';
    ctx.beginPath();
    ctx.moveTo(96, 368);
    ctx.bezierCurveTo(160, 362, 240, 360, 300, 360);
    ctx.lineTo(306, 376);
    ctx.bezierCurveTo(240, 378, 160, 380, 100, 384);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(96, 368);
    ctx.bezierCurveTo(160, 362, 240, 360, 300, 360);
    ctx.stroke();
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(92, 360, 8, 44);
    ctx.fillRect(302, 356, 8, 44);
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(92, 360, 8, 6);
    ctx.fillRect(302, 356, 8, 6);
    // Final gloss streak, clipped to the flank.
    ctx.save();
    flankPath(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(200, 396); ctx.lineTo(260, 394);
    ctx.lineTo(180, 560); ctx.lineTo(140, 560);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---- VARIANT A scene: 3/4 rear-side hero, line behind, gantry overhead ----
  function drawFinishSceneA(ctx) {
    var i, px, rnd;
    // Sky.
    var g = ctx.createLinearGradient(0, 0, 0, 340);
    g.addColorStop(0, '#3f9be0'); g.addColorStop(0.6, '#8fd0ee'); g.addColorStop(1, '#dceef7');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 572, 340);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    cloud(ctx, 120, 60, 110); cloud(ctx, 380, 90, 140); cloud(ctx, 480, 40, 80);
    // Grass verge — the ground everything stands on.
    var vg = ctx.createLinearGradient(0, 308, 0, 336);
    vg.addColorStop(0, '#6fa055'); vg.addColorStop(1, '#3f7034');
    ctx.fillStyle = vg; ctx.fillRect(0, 308, 572, 28);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 333, 572, 3);
    // Trees: 2 behind the stand + 6 varied pines right of the road.
    pine(ctx, 256, 326, 56, 11); pine(ctx, 282, 326, 46, 23);
    var treeX = [428, 452, 476, 498, 520, 544];
    var treeH = [66, 52, 60, 44, 56, 40];
    for (i = 0; i < 6; i++) pine(ctx, treeX[i], 330, treeH[i], 31 + i * 17);
    legacyEdgeTree(ctx);
    // Grandstand (left, receding toward the VP): roof + columns.
    ctx.fillStyle = '#0d1b2e';
    ctx.beginPath();
    ctx.moveTo(0, 108); ctx.lineTo(250, 118); ctx.lineTo(244, 132); ctx.lineTo(0, 122);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c22a24';
    ctx.beginPath();
    ctx.moveTo(0, 122); ctx.lineTo(244, 132); ctx.lineTo(242, 136); ctx.lineTo(0, 126);
    ctx.closePath(); ctx.fill();
    for (i = 0; i < 3; i++) {
      ctx.fillStyle = '#0d1b2e';
      ctx.fillRect(40 + i * 90, 126, 10, 26);
    }
    // Four receding tiers with real people in rows.
    var tierCols = ['#c22a24', '#d9a400', '#1f9a8e', '#e8dcc0'];
    var crowdCols = ['#ffffff', '#f2b705', '#e5322d', '#2ec4b6', '#7b2ff7', '#ff7a1a', '#0d1b2e'];
    for (i = 0; i < 4; i++) {
      var yT = 150 + i * 34, yB = yT + 26, rX = 250 - i * 18;
      ctx.fillStyle = tierCols[i];
      ctx.beginPath();
      ctx.moveTo(0, yT); ctx.lineTo(rX - 14, yT); ctx.lineTo(rX, yB); ctx.lineTo(0, yB);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, yB, rX, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(0, yB - 4, rX, 2);
      rnd = seedRand(500 + i * 131);
      for (var row = 0; row < 2; row++) {
        var cy = yT + 6 + row * 10;
        for (px = 8; px < rX - 10; px += 8) {
          crowdPerson(ctx, px + (rnd() - 0.5) * 3, cy, crowdCols[Math.floor(rnd() * crowdCols.length)]);
        }
      }
    }
    // Base band + plinth: the stand stands ON the verge.
    ctx.fillStyle = '#3a414d'; ctx.fillRect(0, 278, 232, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, 278, 232, 2);
    ctx.fillStyle = '#e5322d'; ctx.fillRect(0, 300, 232, 6);
    ctx.fillStyle = '#343b47'; ctx.fillRect(0, 306, 232, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, 306, 232, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (i = 1; i < 4; i++) ctx.fillRect(i * 58, 306, 2, 26);
    // Road: gravel shoulders, asphalt, sheen, edges, tyre marks, dashes.
    // (Gravel quad is clamped to x<=572 so nothing spills under the panel.)
    ctx.fillStyle = 'rgba(185,178,160,0.8)';
    ctx.beginPath(); ctx.moveTo(140, 330); ctx.lineTo(430, 330); ctx.lineTo(572, 640); ctx.lineTo(0, 640); ctx.closePath(); ctx.fill();
    var rg = ctx.createLinearGradient(0, 330, 0, 640);
    rg.addColorStop(0, '#3a4152'); rg.addColorStop(1, '#232833');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.moveTo(150, 330); ctx.lineTo(420, 330); ctx.lineTo(572, 640); ctx.lineTo(0, 640); ctx.closePath(); ctx.fill();
    var sheen = ctx.createLinearGradient(150, 330, 572, 640);
    sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.10)');
    ctx.fillStyle = sheen;
    ctx.beginPath(); ctx.moveTo(150, 330); ctx.lineTo(420, 330); ctx.lineTo(572, 640); ctx.lineTo(0, 640); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(244,234,211,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(150, 330); ctx.lineTo(0, 640); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(420, 330); ctx.lineTo(572, 640); ctx.stroke();
    ctx.strokeStyle = 'rgba(10,14,24,0.28)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(250, 340); ctx.bezierCurveTo(230, 440, 190, 540, 150, 640); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(330, 340); ctx.bezierCurveTo(340, 440, 380, 540, 420, 640); ctx.stroke();
    ctx.fillStyle = 'rgba(244,234,211,0.85)';
    for (i = 0; i < 6; i++) {
      var t = i / 6, y = 350 + t * t * 270, wdt = 3 + t * 9;
      ctx.fillRect(285 - wdt / 2, y, wdt, 8 + t * 22);
    }
    // FINISH LINE — painted ON the asphalt; the car has JUST crossed it.
    checkerStrip(ctx, 58, 566, 516, 566, 548, 596, 26, 596, 12, 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(58, 566); ctx.lineTo(516, 566); ctx.stroke();
    // Gantry: solid posts + base plates + beam. The beam is RAISED to
    // y 312-344 (spec's 324-356 leaves only 4 px under the wing top at
    // y=356; the spec authorises raising it, and the checklist needs
    // >= 12 px of sky gap — here it is exactly 12 px to the endplate).
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(16, 344, 28, 236);
    ctx.fillRect(528, 344, 28, 236);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(41, 344, 3, 236); ctx.fillRect(528, 344, 3, 236);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(16, 344, 3, 236); ctx.fillRect(553, 344, 3, 236);
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(8, 580, 44, 8); ctx.fillRect(520, 580, 44, 8);
    ctx.fillStyle = '#9aa4ae';
    ctx.beginPath(); ctx.arc(18, 584, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(42, 584, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(530, 584, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(554, 584, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(16, 312, 540, 32);
    for (i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? '#0a0a0a' : '#ffffff';
      ctx.fillRect(16 + i * 45, 317, 45, 22);
    }
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(16, 312, 540, 5); ctx.fillRect(16, 339, 540, 5);
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(16, 312, 540, 3);
    // Car contact shadow (falls ONTO the finish line).
    A.softShadow(ctx, 290, 608, 480, 26, 0.5);
    A.softShadow(ctx, 170, 606, 260, 16, 0.55);
    // Hero car.
    drawCarRear34(ctx);
    // Confetti burst from the gantry centre (286,340).
    drawConfetti(ctx, confettiList(286, 340, 220, 20261203, [36, 536, 356, 612], 15));
    legacyEdgeConfetti(ctx);
    A.vignette(ctx, 572, 640, 0.18);
  }

  // ---- VARIANT B car: low side-profile hero, 516x216 (x 28-544, y 396-612) ----
  function drawCarSideHero(ctx) {
    function bodyPath() {
      ctx.beginPath();
      ctx.moveTo(544, 498);
      ctx.bezierCurveTo(510, 480, 470, 460, 430, 442);
      ctx.bezierCurveTo(420, 430, 410, 416, 400, 404);
      ctx.bezierCurveTo(360, 400, 330, 398, 300, 398);
      ctx.bezierCurveTo(270, 398, 240, 400, 220, 404);
      ctx.bezierCurveTo(190, 414, 150, 428, 120, 442);
      ctx.bezierCurveTo(90, 452, 60, 460, 36, 470);
      ctx.bezierCurveTo(30, 495, 28, 520, 28, 540);
      ctx.bezierCurveTo(32, 560, 44, 572, 60, 580);
      ctx.bezierCurveTo(200, 580, 380, 580, 520, 560);
      ctx.bezierCurveTo(532, 556, 540, 536, 544, 520);
      ctx.lineTo(544, 498);
      ctx.closePath();
    }
    var bg = ctx.createLinearGradient(28, 398, 544, 600);
    bg.addColorStop(0, '#ff5a4d'); bg.addColorStop(0.45, '#e5322d'); bg.addColorStop(1, '#8f130f');
    ctx.fillStyle = bg;
    bodyPath(); ctx.fill();
    // Twin stripes over roof/hood/deck, following the silhouette
    // (clipped to the body; the glasshouse covers them in the cabin).
    ctx.save();
    bodyPath(); ctx.clip();
    ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(40, 478); ctx.lineTo(120, 450); ctx.lineTo(220, 412);
    ctx.lineTo(300, 406); ctx.lineTo(400, 412); ctx.lineTo(430, 450); ctx.lineTo(540, 506);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(40, 496); ctx.lineTo(120, 466); ctx.lineTo(220, 428);
    ctx.lineTo(300, 422); ctx.lineTo(400, 428); ctx.lineTo(430, 466); ctx.lineTo(540, 520);
    ctx.stroke();
    ctx.restore();
    // Glasshouse + highlight + B-pillar + mirror.
    ctx.fillStyle = 'rgba(10,18,32,0.92)';
    ctx.beginPath();
    ctx.moveTo(410, 440); ctx.lineTo(390, 406); ctx.lineTo(310, 400);
    ctx.lineTo(230, 406); ctx.lineTo(150, 442); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(360, 436); ctx.lineTo(380, 408); ctx.lineTo(392, 410); ctx.lineTo(374, 438);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(297, 402, 6, 40);
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(402, 434, 12, 3);
    ctx.fillStyle = '#0d1b2e';
    ctx.beginPath(); ctx.ellipse(416, 432, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    // Door shut-line + side intake.
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(310, 444); ctx.bezierCurveTo(318, 490, 324, 530, 330, 568); ctx.stroke();
    ctx.fillStyle = 'rgba(8,10,14,0.85)';
    ctx.beginPath();
    ctx.moveTo(250, 500); ctx.lineTo(300, 496);
    ctx.lineTo(292, 528); ctx.lineTo(246, 528);
    ctx.closePath(); ctx.fill();
    // Side skirt (clipped to the body) + front splitter + rear diffuser.
    ctx.save();
    bodyPath(); ctx.clip();
    ctx.fillStyle = 'rgba(8,10,14,0.9)';
    ctx.fillRect(60, 570, 460, 8);
    ctx.restore();
    ctx.fillStyle = '#0c0d10';
    ctx.beginPath();
    ctx.moveTo(500, 562); ctx.lineTo(544, 522); ctx.lineTo(544, 546); ctx.lineTo(512, 570);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0c0d10';
    ctx.beginPath();
    ctx.moveTo(30, 545); ctx.lineTo(58, 578); ctx.lineTo(86, 576); ctx.lineTo(48, 542);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(44, 550, 2, 22); ctx.fillRect(56, 554, 2, 20); ctx.fillRect(68, 556, 2, 18);
    ctx.fillStyle = '#ff2e2e';
    ctx.fillRect(40, 556, 8, 5);
    // Headlight / taillight.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.ellipse(536, 492, 8, 3.5, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff1e1e';
    ctx.beginPath();
    ctx.moveTo(30, 480); ctx.lineTo(38, 482); ctx.lineTo(38, 500); ctx.lineTo(30, 498);
    ctx.closePath(); ctx.fill();
    // Number roundel + GT-R script.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(330, 490, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0d1b2e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#0d1b2e';
    ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('27', 330, 491);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'italic bold 13px Arial'; ctx.textAlign = 'left';
    ctx.fillText('GT-R', 336, 542);
    // Wheels: full circles in arches, rims + spokes + caliper ticks.
    A.drawWheel(ctx, 140, 556, 48);
    A.drawWheel(ctx, 430, 556, 46);
    caliper(ctx, 140, 556, 48);
    caliper(ctx, 430, 556, 46);
    // Arch lips.
    ctx.strokeStyle = '#8f130f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(140, 556, 56, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(430, 556, 54, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(140, 556, 52, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(430, 556, 50, Math.PI, Math.PI * 2); ctx.stroke();
    // Rear wing at the TAIL only: blade + struts to the decklid + endplate.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.moveTo(28, 403); ctx.lineTo(120, 395); ctx.lineTo(124, 411); ctx.lineTo(32, 419);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#101216';
    ctx.fillRect(52, 412, 10, 54);
    ctx.fillRect(96, 412, 10, 38);
    ctx.fillStyle = '#101216';
    ctx.beginPath();
    ctx.moveTo(28, 396);
    ctx.bezierCurveTo(60, 390, 96, 388, 120, 388);
    ctx.lineTo(124, 404);
    ctx.bezierCurveTo(96, 404, 60, 406, 32, 412);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 396);
    ctx.bezierCurveTo(60, 390, 96, 388, 120, 388);
    ctx.stroke();
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(28, 392, 8, 40);
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(28, 392, 8, 6);
    // Gloss, clipped to the silhouette.
    ctx.save();
    bodyPath(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(60, 452); ctx.lineTo(520, 452);
    ctx.lineTo(520, 468); ctx.lineTo(60, 468);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(240, 470); ctx.lineTo(300, 470);
    ctx.lineTo(260, 570); ctx.lineTo(220, 570);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---- VARIANT B scene: low side-profile hero, line under the car ----
  function drawFinishSceneB(ctx) {
    var i, px, rnd;
    // Sky.
    var g = ctx.createLinearGradient(0, 0, 0, 330);
    g.addColorStop(0, '#3f9be0'); g.addColorStop(0.6, '#8fd0ee'); g.addColorStop(1, '#dceef7');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 572, 330);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    cloud(ctx, 120, 60, 110); cloud(ctx, 420, 90, 130);
    // Distant grass (far side of the track).
    var dg = ctx.createLinearGradient(0, 330, 0, 470);
    dg.addColorStop(0, '#a8c48f'); dg.addColorStop(1, '#5c8f4a');
    ctx.fillStyle = dg; ctx.fillRect(0, 330, 572, 140);
    // Distant treeline on the far field (fills the empty middle band).
    ctx.fillStyle = 'rgba(29,90,48,0.75)';
    ctx.beginPath();
    ctx.moveTo(0, 440);
    ctx.bezierCurveTo(80, 420, 160, 432, 240, 424);
    ctx.bezierCurveTo(320, 416, 400, 430, 480, 422);
    ctx.bezierCurveTo(520, 418, 550, 426, 572, 422);
    ctx.lineTo(572, 440); ctx.lineTo(0, 440);
    ctx.closePath(); ctx.fill();
    // Far-side grandstand: small, muted, background only.
    ctx.fillStyle = '#a85a52';
    ctx.beginPath();
    ctx.moveTo(0, 368); ctx.lineTo(260, 376); ctx.lineTo(254, 384); ctx.lineTo(0, 376);
    ctx.closePath(); ctx.fill();
    var tierColsB = ['#a85a52', '#b89a4a', '#5a9a90'];
    for (i = 0; i < 3; i++) {
      var yT = 388 + i * 22, yB = yT + 16, rX = 250 - i * 12;
      ctx.fillStyle = tierColsB[i];
      ctx.beginPath();
      ctx.moveTo(0, yT); ctx.lineTo(rX - 10, yT); ctx.lineTo(rX, yB); ctx.lineTo(0, yB);
      ctx.closePath(); ctx.fill();
      rnd = seedRand(900 + i * 57);
      for (px = 8; px < rX - 8; px += 7) {
        ctx.fillStyle = ['#ffffff', '#f2b705', '#e8dcc0', '#2ec4b6'][Math.floor(rnd() * 4)];
        ctx.beginPath(); ctx.arc(px, yT + 7, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 3, yT + 12, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#4a4f58'; ctx.fillRect(0, 452, 248, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, 452, 248, 2);
    // Far-side pines on the grass strip.
    var treeXB = [310, 350, 392, 440, 490, 540];
    var treeHB = [52, 38, 46, 32, 42, 30];
    for (i = 0; i < 6; i++) pine(ctx, treeXB[i], 468, treeHB[i], 41 + i * 19);
    // Legacy edge tree on the horizon (keeps the panel byte-identical).
    legacyEdgeTree(ctx);
    // Track: asphalt band + sheen + tyre arcs.
    var ag = ctx.createLinearGradient(0, 470, 0, 640);
    ag.addColorStop(0, '#3a4152'); ag.addColorStop(1, '#232833');
    ctx.fillStyle = ag; ctx.fillRect(0, 470, 572, 170);
    var sh2 = ctx.createLinearGradient(0, 470, 572, 640);
    sh2.addColorStop(0, 'rgba(255,255,255,0.10)');
    sh2.addColorStop(0.5, 'rgba(255,255,255,0.02)');
    sh2.addColorStop(1, 'rgba(255,255,255,0.08)');
    ctx.fillStyle = sh2; ctx.fillRect(0, 470, 572, 170);
    ctx.strokeStyle = 'rgba(10,14,24,0.20)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(0, 560); ctx.bezierCurveTo(180, 580, 380, 580, 572, 556); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 600); ctx.bezierCurveTo(200, 616, 380, 616, 572, 596); ctx.stroke();
    // Far kerb: red-white blocks along the far edge (clamped to x<=572
    // so nothing spills under the panel).
    for (i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 ? '#e5322d' : '#f4ead3';
      ctx.fillRect(i * 24, 470, Math.min(24, 572 - i * 24), 16);
    }
    // FINISH LINE — receding band under the car (Sol fix 3): widened to
    // (300,470)-(400,470)-(460,640)-(325,640) so enough checker stays
    // exposed between/beside the wheels to read at thumbnail size.
    checkerStrip(ctx, 300, 470, 400, 470, 460, 640, 325, 640, 6, 8);
    // Gantry side-on: far post on the far kerb.
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(230, 318, 18, 152);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(230, 318, 2, 152);
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(226, 464, 26, 6);
    // Beam (Sol fix 2): shallow and substantial — 22 px face + 6 px dark
    // underside, from the far post top (239,318) to the relocated near
    // post (559,250). Checkers confined to the face, foreshortened
    // toward the far end (u = 1-(1-v)^1.5); red trim on the top edge and
    // on the underside's bottom edge. The old steep diagonal (374,196)->
    // (238,318) that formed the towering "7" is gone.
    var bnx = 559, bny = 250, bfx = 239, bfy = 318;
    ctx.fillStyle = '#0d1b2e';
    ctx.beginPath();
    ctx.moveTo(bfx, bfy); ctx.lineTo(bnx, bny);
    ctx.lineTo(bnx, bny + 22); ctx.lineTo(bfx, bfy + 22);
    ctx.closePath(); ctx.fill();
    for (i = 0; i < 10; i++) {
      var u0 = 1 - Math.pow(1 - i / 10, 1.5), u1 = 1 - Math.pow(1 - (i + 1) / 10, 1.5);
      var ax = bnx + (bfx - bnx) * u0, ay = bny + (bfy - bny) * u0;
      var bx = bnx + (bfx - bnx) * u1, by = bny + (bfy - bny) * u1;
      var cx2 = bnx + (bfx - bnx) * u1, cy2 = bny + 22 + (bfy - bny) * u1;
      var dx = bnx + (bfx - bnx) * u0, dy = bny + 22 + (bfy - bny) * u0;
      ctx.fillStyle = i % 2 ? '#0a0a0a' : '#ffffff';
      ctx.beginPath();
      ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx2, cy2); ctx.lineTo(dx, dy);
      ctx.closePath(); ctx.fill();
    }
    // Dark underside, 6 px below the face.
    ctx.fillStyle = '#070b14';
    ctx.beginPath();
    ctx.moveTo(bfx, bfy + 22); ctx.lineTo(bnx, bny + 22);
    ctx.lineTo(bnx, bny + 28); ctx.lineTo(bfx, bfy + 28);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e5322d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bfx, bfy); ctx.lineTo(bnx, bny); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bfx, bfy + 28); ctx.lineTo(bnx, bny + 28); ctx.stroke();
    // Near post (Sol fix 1): moved + slimmed to x=550-568 (18 px), running
    // continuously from the beam connection (y=250) to the asphalt (y=600).
    // It clears the car's nose (x=544) by 6 px, so the whole shaft is
    // visible — no more disconnected slab/base illusion. Drawn AFTER the
    // beam so the beam terminates into the post. A vertical gradient, a
    // gold band and a vertical gold FINISH label break up the flat mass.
    var pg = ctx.createLinearGradient(550, 250, 550, 600);
    pg.addColorStop(0, '#2a3a52'); pg.addColorStop(1, '#0d1b2e');
    ctx.fillStyle = pg;
    ctx.fillRect(550, 250, 18, 350);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(550, 250, 3, 350);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(565, 250, 3, 350);
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(550, 296, 18, 14);
    // Vertical FINISH label: the 18 px post is too narrow for horizontal
    // text, so it runs bottom-to-top down the shaft, clear of the beam
    // (underside ends y=278) and of the car nose (y>=488).
    ctx.save();
    ctx.translate(559, 380);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#f2b705';
    ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('FINISH', 0, 0);
    ctx.restore();
    // Car shadow.
    A.softShadow(ctx, 286, 604, 520, 20, 0.5);
    A.softShadow(ctx, 140, 604, 130, 12, 0.55);
    A.softShadow(ctx, 430, 604, 130, 12, 0.55);
    // Hero car (side profile).
    drawCarSideHero(ctx);
    // Low bushes framing the bottom corners.
    bush(ctx, 0, 640, 64, 40);
    bush(ctx, 572, 640, 64, 40);
    // Near post base plate — drawn AFTER the bushes on purpose: the
    // right corner bush's top edge (y~606-612) would otherwise bury the
    // plate's bottom edge. Plate + 4 bolts stay fully visible on the
    // asphalt at the post's foot. Max x = 570, 2 px clear of the panel.
    ctx.fillStyle = '#0d1b2e';
    ctx.fillRect(546, 600, 24, 12);
    ctx.fillStyle = '#9aa4ae';
    for (i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(550 + i * 6, 606, 2, 0, Math.PI * 2); ctx.fill();
    }
    // Confetti burst from the beam midpoint (400,284) — the old origin was
    // the near post top, but at the frame's right edge (559,250) the radial
    // burst would pile ~35 pieces against the x=568 clamp. The beam
    // midpoint spreads the burst evenly. Pieces landing on/just below the
    // beam's lower edge are pushed 22 px down so the gap under the beam
    // stays open (beam underside bottom: (239,346)-(559,278)).
    var pieces = confettiList(400, 284, 180, 20261204, [28, 544, 388, 612], 10);
    for (i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (p.x >= 235 && p.x <= 563) {
        var yLow = 346 - (p.x - 239) * 0.2125;
        if (p.y >= yLow - 4 && p.y <= yLow + 12) p.y += 22;
      }
    }
    drawConfetti(ctx, pieces);
    legacyEdgeConfetti(ctx);
    A.vignette(ctx, 572, 640, 0.18);
  }

  // Checkered strip across a perspective quad: top edge (x0,y0)->(x1,y1),
  // bottom edge (x3,y3)->(x2,y2); cols across, rows deep. Deterministic.
  function checkerStrip(ctx, x0, y0, x1, y1, x2, y2, x3, y3, cols, rows) {
    var r, c, t0, t1, u0, u1, ax, ay, bx, by, cx, cy, dx, dy;
    for (r = 0; r < rows; r++) {
      t0 = r / rows; t1 = (r + 1) / rows;
      for (c = 0; c < cols; c++) {
        u0 = c / cols; u1 = (c + 1) / cols;
        ax = x0 + (x3 - x0) * t0; ay = y0 + (y3 - y0) * t0;
        bx = x1 + (x2 - x1) * t0; by = y1 + (y2 - y1) * t0;
        cx = x1 + (x2 - x1) * t1; cy = y1 + (y2 - y1) * t1;
        dx = x0 + (x3 - x0) * t1; dy = y0 + (y3 - y0) * t1;
        ctx.fillStyle = ((r + c) % 2) ? '#0a0a0a' : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(ax + (bx - ax) * u0, ay + (by - ay) * u0);
        ctx.lineTo(ax + (bx - ax) * u1, ay + (by - ay) * u1);
        ctx.lineTo(dx + (cx - dx) * u1, dy + (cy - dy) * u1);
        ctx.lineTo(dx + (cx - dx) * u0, dy + (cy - dy) * u0);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(10,14,24,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3);
    ctx.closePath(); ctx.stroke();
  }

  R.drawRace = drawRace;
  R.drawFinish = drawFinish;
})(typeof window !== 'undefined' ? window : globalThis);
