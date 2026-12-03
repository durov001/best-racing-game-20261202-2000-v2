// sim.js — deterministic race simulation: player physics, AI rivals,
// lap timing, positions, apex mechanic. Pure math, no DOM; node-testable.
// All speeds in m/s internally; km/h only at the display edge.
(function (root) {
  'use strict';

  function kmh(ms) { return ms * 3.6; }
  function ms(kmhV) { return kmhV / 3.6; }

  function makeRacer(car, paceMs, lat) {
    return { car: car, pace: paceMs, lat: lat || 0, s: 0, lap: 1,
      lapStart: 0, lapTimes: [], total: 0, finished: false, speed: paceMs,
      wob: Math.random };
  }

  // corners: [{at: fraction of lap, apex: km/h, name, dir}]
  function createRace(track, car, laps, corners, rivalPaces, opts) {
    opts = opts || {};
    var race = {
      track: track, laps: laps, car: car, corners: corners || [],
      time: 0, dt: 1 / 60, score: 0, finished: false,
      player: { s: 0, lat: 0, speed: 0, lap: 1, lapStart: 0, lapTimes: [],
        total: 0, finished: false, topSpeed: 0, gear: 1, apexLog: [],
        brakeWatch: null,
        nextCorner: null, lastCornerIdx: -1, lapStartTime: 0 },
      rivals: [], events: [], autopilot: !!opts.autopilot,
      // Autopilot: cruise is the straight-line cap (m/s); per-lap corner
      // multipliers tune lap times without touching top speed.
      cruise: opts.cruise || null, // [m/s per lap] for autopilot
      cornerBoost: opts.cornerBoost || [1, 1, 1],
      brakeDist: opts.brakeDist || [280, 280, 280],
      wobAmp: opts.wobble === false ? 0 : 0.02,
      apexNailed: 0, apexMissed: 0, penalty: 0
    };
    var i, rp;
    for (i = 0; i < rivalPaces.length; i++) {
      rp = rivalPaces[i];
      var r = makeRacer(rp.car, rp.pace, rp.lat);
      r.name = rp.name; r.num = rp.num; r.short = rp.short; r.cls = rp.cls;
      r.color = rp.color; r.grid = i;
      // Staggered grid: each rival starts a few metres behind the line.
      r.s = -8 - i * 7;
      race.rivals.push(r);
    }
    return race;
  }

  function totalDist(race, r) {
    return (r.lap - 1) * race.track.len + (r.s < 0 ? 0 : r.s);
  }

  // Rank: finished racers first by total time, then the rest by distance
  // covered. (A finished racer's wrapped s no longer measures progress.)
  function positions(race) {
    var entries = [];
    function add(r, who, isPlayer) {
      entries.push({ who: who, isPlayer: isPlayer, finished: !!r.finished,
        total: r.total || 0, d: totalDist(race, r) });
    }
    add(race.player, 'YOU', true);
    var i;
    for (i = 0; i < race.rivals.length; i++) add(race.rivals[i], race.rivals[i].name, false);
    entries.sort(function (a, b) {
      if (a.finished && b.finished) return a.total - b.total;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.d - a.d;
    });
    for (i = 0; i < entries.length; i++) entries[i].pos = i + 1;
    return entries;
  }

  function playerPosition(race) {
    var ps = positions(race), i;
    for (i = 0; i < ps.length; i++) if (ps[i].isPlayer) return ps[i].pos;
    return 6;
  }

  // Next car ahead of the player: name + gap in metres.
  function nextCar(race) {
    var pd = totalDist(race, race.player), best = null, i, d;
    var all = race.rivals.slice();
    for (i = 0; i < all.length; i++) {
      d = totalDist(race, all[i]) - pd;
      if (d > 0 && (!best || d < best.gap)) best = { r: all[i], gap: d };
    }
    if (!best) return null;
    return { num: best.r.num, short: best.r.short, name: best.r.name, gap: Math.round(best.gap) };
  }

  // Corner the player is approaching (within 260 m ahead on this lap).
  function upcomingCorner(race) {
    var p = race.player, L = race.track.len, s = ((p.s % L) + L) % L, i, cs;
    for (i = 0; i < race.corners.length; i++) {
      cs = race.corners[i].at * L;
      var ahead = cs - s; if (ahead < 0) ahead += L;
      if (ahead < 260) return { c: race.corners[i], dist: ahead, s: cs };
    }
    return null;
  }

  function stepPlayer(race, input) {
    var p = race.player, tr = race.track, L = tr.len, dt = race.dt;
    var car = race.car;
    var topMs = ms(car.topKmh);
    var target;
    // Entry speed for the corner report: the speed when the next corner
    // first comes within call range (260 m), tracked for every driver
    // (autopilot or human) so the results screen can show real per-corner
    // braked distances and exit speeds.
    var up0 = upcomingCorner(race);
    if (up0) {
      var wk = up0.c.name + '|' + p.lap;
      if (!p.brakeWatch || p.brakeWatch.key !== wk) {
        p.brakeWatch = { key: wk, entry: kmh(p.speed) };
      }
    }
    if (race.autopilot) {
      var lapIdx = Math.min(p.lap - 1, race.cruise.length - 1);
      target = race.cruise[lapIdx];
      var up = up0;
      if (up) {
        var lapIdx2 = Math.min(p.lap - 1, race.cornerBoost.length - 1);
        var apexMs = ms(up.c.apex) * 0.98 * race.cornerBoost[lapIdx2];
        // Brake before the corner: the closer, the harder the cap bites.
        var brakeDist = race.brakeDist[Math.min(p.lap - 1, race.brakeDist.length - 1)];
        if (up.dist < brakeDist) {
          var f = up.dist / brakeDist;
          target = Math.min(target, apexMs + (target - apexMs) * f * f);
        }
      }
      // Racing line: gentle weave toward the inside of the next corner.
      var lineTarget = up ? (up.c.dir === 'LEFT' ? -0.45 : 0.45) : 0;
      p.lat += (lineTarget - p.lat) * Math.min(1, dt * 1.6);
    } else {
      if (input.throttle) target = topMs;
      else if (input.brake) target = 0;
      else target = p.speed * 0.985; // coast
      var steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
      var sf = Math.min(1, p.speed / 18);
      p.lat += steer * dt * 1.5 * sf * (0.55 + car.han / 200);
      if (Math.abs(p.lat) > 1) p.lat = Math.sign(p.lat);
    }
    // Accelerate / brake toward target.
    var accel = (target > p.speed) ? (9 + car.acc / 12) : 26;
    if (target > p.speed) p.speed = Math.min(target, p.speed + accel * dt);
    else p.speed = Math.max(target, p.speed - accel * dt);
    // Off-track scrub.
    if (Math.abs(p.lat) > 0.88) p.speed = Math.max(p.speed - 6 * dt, ms(60));
    if (p.speed < 0) p.speed = 0;
    var prevS = p.s;
    p.s += p.speed * dt;
    if (kmh(p.speed) > p.topSpeed) p.topSpeed = kmh(p.speed);
    p.gear = Math.min(6, 1 + Math.floor(kmh(p.speed) / 55));
    // Apex evaluation: crossing a corner's s on this lap.
    var i, cs, sLap = ((p.s % L) + L) % L, sPrev = ((prevS % L) + L) % L;
    for (i = 0; i < race.corners.length; i++) {
      cs = race.corners[i].at * L;
      var crossed = (sPrev < cs && sLap >= cs) || (sPrev > sLap && (cs >= sPrev || cs < sLap));
      if (crossed && race.player.lastCornerIdx !== i + p.lap * 100) {
        race.player.lastCornerIdx = i + p.lap * 100;
        // Corner split (race-time into this lap) for the TURN vs L1 delta.
        race.splits = race.splits || {};
        race.splits[race.corners[i].name] = race.splits[race.corners[i].name] || [];
        race.splits[race.corners[i].name].push(race.time - (p.lapStartTime || 0));
        var sp = kmh(p.speed), ap = race.corners[i].apex;
        // Corner-report record: entry speed (when the corner first came
        // into call range), exit speed (at the apex), and the braking
        // distance derived from them with the sim's own brake decel
        // (26 m/s^2): d = (v_entry^2 - v_exit^2) / (2 * 26). All three
        // inputs are measured sim state, never typed text.
        var bw = p.brakeWatch, entryKmh = sp;
        if (bw && bw.key === (race.corners[i].name + '|' + p.lap)) entryKmh = bw.entry;
        var entryMs = ms(entryKmh), exitMs = p.speed;
        var brakedM = Math.max(0, (entryMs * entryMs - exitMs * exitMs) / 52);
        var nailed = sp <= ap + 8;
        p.apexLog.push({ corner: race.corners[i].name, dir: race.corners[i].dir,
          lap: p.lap, entry: Math.round(entryKmh), exit: Math.round(sp),
          braked: Math.round(brakedM), nailed: nailed });
        if (nailed) {
          race.apexNailed++;
          race.score += 250;
          race.events.push({ t: race.time, kind: 'apex', text: 'APEX NAILED +250', corner: race.corners[i].name });
          p.speed = Math.min(p.speed + ms(12), topMs); // small boost
        } else {
          race.apexMissed++;
          race.penalty += 0.8;
          race.events.push({ t: race.time, kind: 'apex-miss', text: 'APEX MISSED −0.8s', corner: race.corners[i].name });
        }
      }
    }
    // Lap crossing, with sub-step interpolation so lap times are exact
    // to the millisecond, not quantised to the 1/60 s step.
    if (p.s >= L) {
      var frac = (L - prevS) / Math.max(p.s - prevS, 1e-9);
      var crossTime = race.time - dt + frac * dt;
      p.s -= L;
      var clock = crossTime + race.penalty;
      var lt = clock - p.lapStart;
      p.lapTimes.push(lt);
      p.lapStart = clock;
      p.lapStartTime = crossTime;
      p.lap++;
      if (p.lap > race.laps) {
        p.finished = true; p.total = clock;
        race.finished = true;
      }
    }
  }

  function stepRival(race, r) {
    var dt = race.dt, L = race.track.len;
    // Deterministic wobble: pace breathes ±2% on a fixed sine of race time.
    var wob = 1 + race.wobAmp * Math.sin(race.time * 0.35 + r.grid * 1.7);
    r.speed = r.pace * wob;
    var prevS = r.s;
    r.s += r.speed * dt;
    if (r.s >= L) {
      var frac = (L - prevS) / Math.max(r.s - prevS, 1e-9);
      var crossTime = race.time - dt + frac * dt;
      r.s -= L;
      r.lapTimes.push(crossTime - r.lapStart);
      r.lapStart = crossTime;
      r.lap++;
      if (r.lap > race.laps) { r.finished = true; r.total = crossTime; }
    }
  }

  function step(race, input) {
    if (race.finished) return;
    race.time += race.dt;
    stepPlayer(race, input || {});
    var i;
    for (i = 0; i < race.rivals.length; i++) {
      if (!race.rivals[i].finished) stepRival(race, race.rivals[i]);
    }
    // Finish when the player finishes (rivals' totals are read then).
    if (race.player.finished) {
      for (i = 0; i < race.rivals.length; i++) {
        var r = race.rivals[i];
        if (!r.finished) r.total = projectedTotal(race, r);
      }
      race.finished = true;
    }
  }

  // Remaining time for an unfinished rival if it kept its pace.
  function estimateRemaining(race, r) {
    var done = totalDist(race, r);
    var full = race.laps * race.track.len;
    return Math.max(0, (full - done) / Math.max(r.pace, 1));
  }

  // Projected total for a rival that has not finished yet. With no
  // wobble the pace is constant, so the projection is exact by algebra
  // (distance left / pace from the finish clock); with wobble it is an
  // estimate from the current position.
  function projectedTotal(race, r) {
    if (race.wobAmp === 0) {
      var offset = 8 + r.grid * 7;
      return (race.laps * race.track.len + offset) / r.pace;
    }
    return race.time + estimateRemaining(race, r);
  }

  function results(race) {
    var rows = [], i;
    rows.push({ pos: 0, name: 'YOU', car: race.car.name,
      cls: 'GT PROTOTYPE', total: race.player.total, laps: race.player.lapTimes.slice(), top: race.player.topSpeed, isPlayer: true });
    for (i = 0; i < race.rivals.length; i++) {
      var r = race.rivals[i];
      var tot = r.finished ? r.total : projectedTotal(race, r);
      rows.push({ pos: 0, name: r.name, car: r.car, cls: r.cls, total: tot, laps: r.lapTimes.slice(), top: kmh(r.pace) * 1.04, isPlayer: false });
    }
    rows.sort(function (a, b) { return a.total - b.total; });
    for (i = 0; i < rows.length; i++) {
      rows[i].pos = i + 1;
      rows[i].gap = i === 0 ? 0 : rows[i].total - rows[0].total;
    }
    return rows;
  }

  function fmtTime(sec) {
    if (sec == null || !isFinite(sec)) return '--:--.--';
    var m = Math.floor(sec / 60), s = sec - m * 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
  }

  var api = { kmh: kmh, ms: ms, createRace: createRace, step: step, positions: positions,
    playerPosition: playerPosition, nextCar: nextCar, upcomingCorner: upcomingCorner,
    results: results, fmtTime: fmtTime, estimateRemaining: estimateRemaining };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BBSim = api;
})(typeof window !== 'undefined' ? window : globalThis);
