// track.js — closed-loop track math (Catmull-Rom spline, arc-length
// parametrisation, corner detection). Pure math, no DOM; node-testable.
(function (root) {
  'use strict';

  function catmull(p0, p1, p2, p3, t) {
    var t2 = t * t, t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    ];
  }

  // Build a sampled loop from control points. `scale` stretches the local
  // 0..100 x 0..62 box to world metres; the loop is then rescaled so its
  // total length equals `targetLen` metres exactly.
  function buildTrack(def, samples, targetLen) {
    samples = samples || 480;
    var pts = def.pts, n = pts.length, raw = [];
    var i, j, t;
    for (i = 0; i < n; i++) {
      for (j = 0; j < 12; j++) {
        t = j / 12;
        raw.push(catmull(pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n], t));
      }
    }
    // Resample uniformly by count, then scale to the target length.
    var total = 0, d;
    for (i = 0; i < raw.length; i++) {
      d = raw[(i + 1) % raw.length];
      total += Math.hypot(d[0] - raw[i][0], d[1] - raw[i][1]);
    }
    var k = (targetLen || def.len) / total;
    var P = [], S = [0], cum = 0;
    for (i = 0; i < samples; i++) {
      var idx = Math.floor(i / samples * raw.length);
      P.push([raw[idx][0] * k, raw[idx][1] * k]);
    }
    for (i = 0; i < samples; i++) {
      d = P[(i + 1) % samples];
      cum += Math.hypot(d[0] - P[i][0], d[1] - P[i][1]);
      S.push(cum);
    }
    var L = S[samples];
    // Normalise cumulative lengths to exactly L.
    for (i = 0; i <= samples; i++) S[i] = S[i] / L * (targetLen || def.len);
    return { pts: P, cum: S, len: (targetLen || def.len), n: samples, def: def };
  }

  // Position + heading at arc distance s (metres, wraps).
  function pointAt(tr, s) {
    var L = tr.len;
    s = ((s % L) + L) % L;
    var cum = tr.cum, n = tr.n, lo = 0, hi = n, mid;
    while (lo < hi) { mid = (lo + hi) >> 1; if (cum[mid + 1] < s) lo = mid + 1; else hi = mid; }
    var i = Math.min(lo, n - 1);
    var seg = cum[i + 1] - cum[i] || 1;
    var f = (s - cum[i]) / seg;
    var a = tr.pts[i], b = tr.pts[(i + 1) % n];
    var x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
    var ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return { x: x, y: y, ang: ang, i: i, f: f };
  }

  // Curvature (turn rate) at sample i — used to find corner apexes.
  function curvatureAt(tr, i) {
    var n = tr.n, a = tr.pts[(i - 3 + n) % n], b = tr.pts[i], c = tr.pts[(i + 3) % n];
    var v1 = [b[0] - a[0], b[1] - a[1]], v2 = [c[0] - b[0], c[1] - b[1]];
    var a1 = Math.atan2(v1[1], v1[0]), a2 = Math.atan2(v2[1], v2[0]);
    var d = a2 - a1;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
  }

  // Detect corner apexes: local maxima of |curvature| above a threshold.
  function findCorners(tr, minTurn) {
    minTurn = minTurn || 0.12;
    var out = [], n = tr.n, i, c;
    for (i = 0; i < n; i++) {
      c = Math.abs(curvatureAt(tr, i));
      if (c > minTurn && c >= Math.abs(curvatureAt(tr, (i - 1 + n) % n)) && c >= Math.abs(curvatureAt(tr, (i + 1) % n))) {
        if (!out.length || tr.cum[i] - out[out.length - 1].s > 60) {
          out.push({ s: tr.cum[i], turn: curvatureAt(tr, i), i: i });
        }
      }
    }
    return out;
  }

  // Minimap polyline: track points mapped into a box (x,y,w,h), 4px padding.
  function minimapPoints(tr, x, y, w, h) {
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, i, p;
    for (i = 0; i < tr.n; i++) {
      p = tr.pts[i];
      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
    }
    var sx = (w - 8) / (maxX - minX || 1), sy = (h - 8) / (maxY - minY || 1);
    var s = Math.min(sx, sy), ox = x + 4 + ((w - 8) - (maxX - minX) * s) / 2, oy = y + 4 + ((h - 8) - (maxY - minY) * s) / 2;
    var out = [];
    for (i = 0; i < tr.n; i += 4) out.push([ox + (tr.pts[i][0] - minX) * s, oy + (tr.pts[i][1] - minY) * s]);
    return out;
  }

  // Angular minimap: the circuit's raw control points mapped into the
  // box, NOT the Catmull-Rom spline. The reference outlines are angular
  // with slightly rounded corners; the spline over-smooths them into
  // blobs (notably Flood Circuit). Same bbox normalisation as above so
  // the two outlines share the same box.
  function minimapControlPoints(def, x, y, w, h) {
    var pts = def.pts, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, i, p;
    for (i = 0; i < pts.length; i++) {
      p = pts[i];
      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
    }
    var sx = (w - 8) / (maxX - minX || 1), sy = (h - 8) / (maxY - minY || 1);
    var s = Math.min(sx, sy), ox = x + 4 + ((w - 8) - (maxX - minX) * s) / 2, oy = y + 4 + ((h - 8) - (maxY - minY) * s) / 2;
    var out = [];
    for (i = 0; i < pts.length; i++) out.push([ox + (pts[i][0] - minX) * s, oy + (pts[i][1] - minY) * s]);
    return out;
  }

  // Point at fraction `frac` along a closed polyline (arc-length walk).
  function pointOnPolyline(pts, frac) {
    var n = pts.length, i, a, b, L, seg = [], total = 0;
    for (i = 0; i < n; i++) {
      a = pts[i]; b = pts[(i + 1) % n];
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      seg.push(L); total += L;
    }
    var d = (((frac % 1) + 1) % 1) * total;
    for (i = 0; i < n; i++) {
      if (d <= seg[i] || i === n - 1) {
        var f = seg[i] ? d / seg[i] : 0;
        a = pts[i]; b = pts[(i + 1) % n];
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      }
      d -= seg[i];
    }
    return pts[0].slice();
  }

  var api = { buildTrack: buildTrack, pointAt: pointAt, curvatureAt: curvatureAt, findCorners: findCorners, minimapPoints: minimapPoints, minimapControlPoints: minimapControlPoints, pointOnPolyline: pointOnPolyline };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BBTrack = api;
})(typeof window !== 'undefined' ? window : globalThis);
