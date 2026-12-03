// main.js — TURBO SALT PRO state machine, input, staging hooks, autotest.
// States: circuits -> garage -> race -> finish. Staging via ?stage=
// (circuits | garage | race | finish) renders a deterministic frozen
// frame for screenshots; ?autotest=1 runs the headless checks.
(function () {
  'use strict';
  var D = window.BBData, T = window.BBTrack, S = window.BBSim, R = window.BBRender;
  var W = 1024, H = 640;

  function cloneRivals() {
    return D.RIVALS.map(function (r, i) {
      return { name: r.name, num: r.num, short: r.short, car: r.car, cls: r.cls,
        color: r.color, lat: (i % 2 ? 0.45 : -0.45), pace: 0 };
    });
  }

  function rivalPacesFor(track, car, laps) {
    // Rivals run near the player's realistic average pace. A flat-out
    // drive averages ~58% of top speed on these twisty circuits (corners
    // + braking), so pace from that — not from top speed — or the field
    // is uncatchable. Spread puts a clean autopilot drive mid-field.
    var expectedLap = track.len / (S.ms(car.topKmh) * 0.58);
    var factors = [0.97, 0.99, 1.005, 1.02, 1.04];
    return cloneRivals().map(function (r, i) {
      r.pace = track.len / (expectedLap * factors[i]);
      return r;
    });
  }

  var game = {
    state: 'circuits', selCircuit: 2, selCar: 4, coins: 4250, level: 9,
    race: null, results: null, finishTrackName: '', finishCarName: '',
    input: { up: false, down: false, left: false, right: false, brake: false, throttle: false },
    frozen: false, last: 0, circuitTracks: {}, time: 0
  };
  window.__game = game;

  function trackFor(def) {
    if (!game.circuitTracks[def.id]) game.circuitTracks[def.id] = T.buildTrack(def, 480, def.len);
    return game.circuitTracks[def.id];
  }

  function cornersFor(def) {
    return (D.CORNERS[def.id] || []).slice();
  }

  function startRace(def, car, opts) {
    opts = opts || {};
    var track = trackFor(def);
    var race = S.createRace(track, car, def.laps, cornersFor(def),
      rivalPacesFor(track, car, def.laps), { autopilot: !!opts.autopilot,
        cruise: opts.cruise || null, cornerBoost: opts.cornerBoost || null,
        brakeDist: opts.brakeDist || null, wobble: opts.wobble });
    race.def = def;
    race.pos = 6;
    game.race = race;
    game.state = 'race';
    game.frozen = false;
    return race;
  }

  // Two-pass staged finish: pass 1 measures the player's autopilot
  // total; pass 2 paces rivals from that measured total + target gaps,
  // so the standings gaps are exact and the player wins by construction.
  function stageFinish() {
    var track = trackFor(D.AZURE);
    var car = { name: 'VANGUARD GT-R', topKmh: 352, acc: 92.4, han: 62.6, nit: 71.4 };
    var ft = D.FINISH_TARGETS;
    function run(rivals) {
      var race = S.createRace(track, car, 3, cornersFor(D.AZURE), rivals,
        { autopilot: true, cruise: ft.cruise, cornerBoost: ft.cornerBoost,
          brakeDist: ft.brakeDist, wobble: false });
      var n = 0;
      while (!race.finished && n < 30000) { S.step(race, {}); n++; }
      return race;
    }
    var pass1 = run([]);
    var total = pass1.player.total;
    var rivals = cloneRivals().map(function (r, i) {
      r.pace = (3 * track.len + 8 + i * 7) / (total + ft.gaps[i]);
      return r;
    });
    var race = run(rivals);
    var rows = S.results(race);
    game.results = { rows: rows, race: race };
    game.finishTrackName = 'AZURE VIADUCT';
    game.finishCarName = 'VANGUARD GT-R';
    game.race = race;
    game.state = 'finish';
    game.frozen = true;
    return race;
  }

  // Staged race shot: Flood Circuit, lap 2/2, 0:59.73, P4, 111 km/h,
  // Sluice Hook 37 m ahead, BRAKING. All values are live race state.
  function stageRace() {
    var def = D.FLOOD;
    var car = D.CARS[4];
    var track = trackFor(def);
    var race = S.createRace(track, car, 2, cornersFor(def), cloneRivals(), {});
    race.def = def;
    var L = track.len;
    var hookS = 0.62 * L;
    race.time = 59.73;
    race.player.lap = 2;
    race.player.lapTimes = [29.20];
    race.player.lapStart = 29.20;
    race.player.lapStartTime = 29.20;
    race.player.s = hookS - 37; // 37 m before Sluice Hook
    race.player.speed = S.ms(111);
    race.player.topSpeed = 187;
    race.player.lat = 0.25;
    race.player.gear = 3;
    race.splits = { 'Sluice hook': [31.40, 31.70] };
    race.turnDelta = 0.30;
    race.score = 1250;
    race.apexNailed = 5;
    race.apexMissed = 0;
    race.autopilotBraking = true;
    // Rivals: 3 ahead (ORO 7 m, MOSS 120 m, REN 260 m), 2 behind. The
    // gaps are spread so the pack has vertical breathing room in the
    // compressed chase view (labels no longer land on the car ahead).
    var gaps = [7, 120, 260, -26, -58];
    var lats = [0.45, -0.6, 0.1, -0.3, 0.3];
    race.rivals.forEach(function (r, i) {
      r.lap = 2; r.lapTimes = [30.10 + i * 0.4]; r.lapStart = 30.10 + i * 0.4;
      r.s = race.player.s + gaps[i];
      r.speed = S.ms(108 + i);
      r.pace = S.ms(110);
      r.lat = lats[i];
    });
    race.pos = 4;
    game.race = race;
    game.state = 'race';
    game.frozen = true;
    game.input.brake = true;
    return race;
  }

  // ---------------- input ----------------
  function onKey(e, down) {
    var k = e.key;
    var handled = true;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') game.input.up = down;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') game.input.down = down;
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') game.input.left = down;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') game.input.right = down;
    else handled = false;
    if (down) {
      if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight') e.preventDefault();
      menuKey(k);
    }
    if (game.state === 'race') {
      game.input.throttle = game.input.up;
      game.input.brake = game.input.down;
    }
    return handled;
  }

  function menuKey(k) {
    if (game.state === 'circuits') {
      if (k === 'ArrowLeft') game.selCircuit = (game.selCircuit + 2) % 3 + (game.selCircuit < 3 ? 0 : 3);
      else if (k === 'ArrowRight') game.selCircuit = (game.selCircuit + 1) % 3 + (game.selCircuit < 3 ? 0 : 3);
      else if (k === 'ArrowUp') game.selCircuit = (game.selCircuit + 3) % 6;
      else if (k === 'ArrowDown') game.selCircuit = (game.selCircuit + 3) % 6;
      else if (k === 'Enter') game.state = 'garage';
    } else if (game.state === 'garage') {
      if (k === 'ArrowLeft') game.selCar = (game.selCar + 11) % 12;
      else if (k === 'ArrowRight') game.selCar = (game.selCar + 1) % 12;
      else if (k === 'ArrowUp') game.selCar = (game.selCar + 6) % 12;
      else if (k === 'ArrowDown') game.selCar = (game.selCar + 6) % 12;
      else if (k === 'Enter') startRace(D.CIRCUITS[game.selCircuit], D.CARS[game.selCar]);
      else if (k === 'Escape') game.state = 'circuits';
    } else if (game.state === 'race') {
      if (k === 'Escape') { game.state = 'garage'; game.race = null; }
    } else if (game.state === 'finish') {
      if (k === 'Enter') { game.state = 'circuits'; game.results = null; }
      else if (k === 'r' || k === 'R') startRace(D.CIRCUITS[game.selCircuit], D.CARS[game.selCar]);
      else if (k === 'g' || k === 'G') { game.state = 'garage'; game.results = null; }
    }
  }

  function onClick(e) {
    var rect = e.target.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (W / rect.width);
    var y = (e.clientY - rect.top) * (H / rect.height);
    if (game.state === 'circuits') {
      for (var i = 0; i < 6; i++) {
        var cx = 28 + (i % 3) * 332, cy = 122 + ((i / 3) | 0) * 224;
        if (x >= cx && x <= cx + 304 && y >= cy && y <= cy + 204) {
          game.selCircuit = i;
          if (e.detail === 2) game.state = 'garage';
          return;
        }
      }
    } else if (game.state === 'garage') {
      for (var j = 0; j < 12; j++) {
        var gx = 16 + (j % 6) * 166, gy = 412 + ((j / 6) | 0) * 88;
        if (x >= gx && x <= gx + 152 && y >= gy && y <= gy + 84) { game.selCar = j; return; }
      }
      if (x >= 250 && x <= 294 && y >= 593 && y <= 637) game.selCar = (game.selCar + 11) % 12;
      else if (x >= 730 && x <= 774 && y >= 593 && y <= 637) game.selCar = (game.selCar + 1) % 12;
      else if (x >= 452 && x <= 702 && y >= 600 && y <= 630) startRace(D.CIRCUITS[game.selCircuit], D.CARS[game.selCar]);
      else if (x >= 322 && x <= 432 && y >= 600 && y <= 630) game.state = 'circuits';
    }
  }

  // ---------------- loop ----------------
  var canvas, ctx;
  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (game.state === 'circuits') R.drawCircuits(ctx, game);
    else if (game.state === 'garage') R.drawGarage(ctx, game);
    else if (game.state === 'race' && game.race) R.drawRace(ctx, game);
    else if (game.state === 'finish' && game.results) R.drawFinish(ctx, game);
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - game.last) / 1000 || 0.016);
    game.last = ts;
    game.time += dt;
    if (game.state === 'race' && game.race && !game.frozen) {
      var race = game.race;
      var steps = Math.max(1, Math.round(dt / race.dt));
      for (var i = 0; i < steps; i++) {
        S.step(race, { throttle: game.input.throttle, brake: game.input.brake,
          left: game.input.left, right: game.input.right });
        if (race.finished) break;
      }
      race.pos = S.playerPosition(race);
      race.autopilotBraking = false;
      if (race.finished) {
        var rows = S.results(race);
        game.results = { rows: rows, race: race };
        game.finishTrackName = race.def.name;
        game.finishCarName = race.car.name;
        game.state = 'finish';
        game.frozen = false;
      }
    }
    draw();
    if (!game.frozen || game.state === 'race' || game.state === 'finish') {
      // Keep rendering live states; frozen staged shots render once more
      // then stop (the frame is already on the canvas).
      if (game.frozen) return;
    }
    requestAnimationFrame(frame);
  }

  // ---------------- autotest ----------------
  function autotest() {
    var out = [];
    function check(name, ok, detail) {
      out.push({ name: name, ok: !!ok, detail: detail || '' });
    }
    try {
      // 1. Full autopilot race completes on Saltpan (3 laps).
      var def = D.CIRCUITS[3];
      var car = D.CARS[4];
      var track = trackFor(def);
      var race = S.createRace(track, car, 3, cornersFor(def),
        rivalPacesFor(track, car, 3),
        { autopilot: true, cruise: [S.ms(car.topKmh) * 0.92, S.ms(car.topKmh) * 0.94, S.ms(car.topKmh) * 0.95],
          cornerBoost: [1, 1.02, 1.04], brakeDist: [280, 280, 280], wobble: true });
      var n = 0, sawLap2 = false, sawPos = {};
      while (!race.finished && n < 60000) {
        S.step(race, {});
        if (race.player.lap >= 2) sawLap2 = true;
        sawPos[S.playerPosition(race)] = true;
        n++;
      }
      check('race completes', race.finished, 'steps=' + n + ' time=' + race.time.toFixed(2));
      check('laps increment', sawLap2 && race.player.lapTimes.length === 3,
        'laps=' + race.player.lapTimes.map(function (x) { return x.toFixed(2); }).join('/'));
      check('positions update', Object.keys(sawPos).length >= 2, 'positions seen=' + Object.keys(sawPos).join(','));
      check('apex mechanic triggers', race.apexNailed + race.apexMissed > 0,
        'nailed=' + race.apexNailed + ' missed=' + race.apexMissed + ' score=' + race.score);
      var rows = S.results(race);
      check('finish screen reached', rows.length === 6 && rows[0].total > 0,
        'winner=' + rows[0].name + ' total=' + S.fmtTime(rows[0].total));
      // 2. Keyboard navigation: circuits -> garage -> race.
      game.state = 'circuits'; game.selCircuit = 2;
      menuKey('Enter');
      check('keyboard circuits->garage', game.state === 'garage');
      game.selCar = 4;
      menuKey('Enter');
      check('keyboard garage->race', game.state === 'race' && !!game.race);
      menuKey('Escape');
      check('keyboard race->garage (esc)', game.state === 'garage');
      game.state = 'finish';
      game.results = { rows: rows, race: race };
      menuKey('Enter');
      check('keyboard finish->circuits', game.state === 'circuits');
      // 3. Staged finish reproduces the reference numbers.
      var fr = stageFinish();
      var frows = game.results.rows;
      check('staged finish total', Math.abs(frows[0].total - 120.89) < 0.05,
        'total=' + S.fmtTime(frows[0].total));
      check('staged finish top speed', Math.round(frows[0].top) === 331, 'top=' + Math.round(frows[0].top));
      check('staged finish gaps', Math.abs(frows[1].gap - 0.30) < 0.01 && Math.abs(frows[5].gap - 2.89) < 0.01,
        'gaps=' + frows.slice(1).map(function (r) { return r.gap.toFixed(2); }).join(','));
      check('staged finish winner', frows[0].isPlayer && frows[0].pos === 1);
      // 4. All screens render without throwing.
      game.state = 'circuits'; draw();
      game.state = 'garage'; draw();
      stageRace(); draw();
      check('all screens render', true);
      check('determinism: staged finish repeatable', (function () {
        var r2 = stageFinish();
        return Math.abs(game.results.rows[0].total - frows[0].total) < 1e-9;
      })(), 'repeat total=' + S.fmtTime(game.results.rows[0].total));
    } catch (err) {
      out.push({ name: 'exception', ok: false, detail: String(err && err.stack || err) });
    }
    var pass = out.every(function (o) { return o.ok; });
    var el = document.getElementById('autotest');
    if (el) el.textContent = JSON.stringify({ pass: pass, checks: out }, null, 2);
    document.title = 'AUTOTEST ' + (pass ? 'PASS' : 'FAIL');
    return { pass: pass, checks: out };
  }
  window.__autotest = autotest;

  // ---------------- boot ----------------
  function boot() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    window.addEventListener('keydown', function (e) { onKey(e, true); });
    window.addEventListener('keyup', function (e) { onKey(e, false); });
    canvas.addEventListener('click', onClick);
    var params = new URLSearchParams(location.search);
    var stage = params.get('stage');
    // Cover variant for the finish scene (?cover=A | ?cover=B); empty =
    // the legacy cover. Only the finish scene reads this; gameplay and
    // the results panel are identical for every value.
    game.coverVariant = params.get('cover') || '';
    if (params.get('autotest') === '1') {
      var res = autotest();
      // Leave the last drawn screen up for the screenshot.
      game.state = 'finish';
      draw();
      return res;
    }
    if (stage === 'garage') { game.state = 'garage'; game.selCar = 4; }
    else if (stage === 'race') { stageRace(); }
    else if (stage === 'finish') { stageFinish(); }
    else { game.state = 'circuits'; game.selCircuit = 2; }
    draw();
    game.last = performance.now();
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
