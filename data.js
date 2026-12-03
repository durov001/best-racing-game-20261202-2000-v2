// BRINEBREAK — Saltworks Grand Prix
// data.js — all game data: palette, circuits, cars, rivals, results.
// Pure data, no DOM. Written fresh for the V2 rebuild.
(function (root) {
  'use strict';

  var PALETTE = {
    navy: '#0d1b2e', navy2: '#101c33', navy3: '#16263f', panel: '#131f38',
    cream: '#f4ead3', cream2: '#e8dcc0', gold: '#f2b705', goldDark: '#c98f04',
    red: '#e5322d', redDark: '#a81f1b', teal: '#2ec4b6', tealDark: '#159a8d',
    white: '#ffffff', ink: '#0a1220', grey: '#8b98ad', sky: '#7ec8e3',
    salt: '#f6e8e8', pink: '#e8a0a8', water: '#39c2c9', sand: '#e9d9a8'
  };

  // Control points are in a local 0..100 x 0..62 box; the track builder
  // Catmull-Rom interpolates them into a closed loop. Each circuit also
  // carries its display data (exact copy from the circuit-select reference).
  var CIRCUITS = [
    { id: 'lighthouse', num: 'R1', name: 'LIGHTHOUSE LOOP', tag: 'CLIFF TOP',
      km: 1.73, corners: 6, laps: 3, len: 1730,
      desc: 'Cliff-top sweeps and one hairpin round the light.',
      mapBg: '#2f6db3', pts: [[18,30],[30,12],[55,10],[72,20],[66,34],[78,46],[62,56],[40,50],[24,52],[12,44]] },
    { id: 'harbour', num: 'R2', name: 'HARBOUR HOOK', tag: 'HARBOUR',
      km: 1.95, corners: 8, laps: 3, len: 1950,
      desc: 'Flat out down the quay, hard on the brakes at the barb.',
      mapBg: '#2a5a7d', pts: [[14,22],[30,14],[58,14],[74,20],[74,34],[58,40],[30,40],[14,48],[26,54],[52,54],[70,48],[78,36],[62,28],[40,28]] },
    { id: 'viaduct', num: 'R3', name: 'VIADUCT EIGHT', tag: 'VALLEY',
      km: 2.34, corners: 9, laps: 3, len: 2340,
      desc: 'Over the arches and under them again, every lap.',
      mapBg: '#3d7a44', pts: [[16,20],[34,12],[52,22],[70,12],[86,22],[70,34],[52,26],[34,36],[16,48],[30,54],[52,44],[72,52],[86,42],[64,30]] },
    { id: 'saltpan', num: 'R4', name: 'SALTPAN COMB', tag: 'SALT FLATS',
      km: 1.82, corners: 10, laps: 3, len: 1820,
      desc: 'One blinding straight, then the teeth of the comb.',
      mapBg: '#d9c48a', pts: [[12,20],[30,14],[50,16],[66,12],[84,18],[84,34],[66,30],[50,36],[66,44],[84,48],[70,54],[50,50],[30,54],[12,48],[12,34]] },
    { id: 'tidewater', num: 'R5', name: 'TIDEWATER CAUSEWAY', tag: 'TIDAL CAUSEWAY',
      km: 2.27, corners: 9, laps: 3, len: 2270,
      desc: 'Two islands, one long causeway and the tide coming in.',
      mapBg: '#5fb3a6', pts: [[14,30],[26,16],[40,24],[52,14],[66,22],[80,16],[88,30],[76,44],[62,38],[48,48],[34,40],[20,46]] },
    { id: 'kilnstone', num: 'R6', name: 'KILNSTONE QUARRY', tag: 'CHALK QUARRY',
      km: 1.88, corners: 7, laps: 3, len: 1880,
      desc: 'Down the bolt to the quarry floor, then climb the benches home.',
      mapBg: '#8a8d90', pts: [[16,40],[28,18],[48,14],[66,20],[84,28],[78,46],[58,52],[40,46],[52,36],[34,32]] }
  ];

  // Flood Circuit — the staged race shot. 2 laps, 1.64 km.
  var FLOOD = { id: 'flood', num: '01', name: 'FLOOD CIRCUIT', tag: 'SALT FLATS',
    km: 1.64, corners: 7, laps: 2, len: 1640,
    desc: 'Salt water on both sides and one late-braking hook.',
    mapBg: '#274b63', pts: [[20,34],[32,14],[54,12],[70,22],[84,32],[72,48],[50,52],[30,50],[14,46]] };

  // Azure Viaduct — the staged finish run. 3 laps, 2.41 km.
  var AZURE = { id: 'azure', num: '07', name: 'AZURE VIADUCT', tag: 'VALLEY',
    km: 2.41, corners: 8, laps: 3, len: 2410,
    desc: 'High arches over blue water, flat out between the towers.',
    mapBg: '#2f6db3', pts: [[16,30],[30,12],[52,14],[70,24],[86,34],[70,48],[48,52],[28,48],[14,40]] };

  // Corner names + apex speeds per circuit (pilot-book calls).
  var CORNERS = {
    flood: [
      { name: 'Sluice hook', dir: 'LEFT', apex: 90, at: 0.62 },
      { name: 'Salt elbow', dir: 'RIGHT', apex: 110, at: 0.30 },
      { name: 'Dune kink', dir: 'LEFT', apex: 140, at: 0.85 }
    ],
    azure: [
      { name: 'Arch entry', dir: 'RIGHT', apex: 150, at: 0.22 },
      { name: 'Tower hairpin', dir: 'LEFT', apex: 85, at: 0.47 },
      { name: 'Blue drop', dir: 'RIGHT', apex: 120, at: 0.71 },
      { name: 'Viaduct kink', dir: 'LEFT', apex: 165, at: 0.90 }
    ],
    saltpan: [
      { name: 'Comb tooth 1', dir: 'RIGHT', apex: 95, at: 0.35 },
      { name: 'Comb tooth 2', dir: 'LEFT', apex: 95, at: 0.55 },
      { name: 'Salt straight', dir: 'RIGHT', apex: 180, at: 0.80 }
    ],
    lighthouse: [ { name: 'Light hairpin', dir: 'LEFT', apex: 70, at: 0.55 } ],
    harbour: [ { name: 'Quay barb', dir: 'RIGHT', apex: 80, at: 0.60 } ],
    viaduct: [ { name: 'Arch dive', dir: 'LEFT', apex: 100, at: 0.50 } ],
    tidewater: [ { name: 'Causeway bend', dir: 'RIGHT', apex: 105, at: 0.50 } ],
    kilnstone: [ { name: 'Quarry bolt', dir: 'LEFT', apex: 90, at: 0.45 } ]
  };

  // The 12 garage cars. Stats are the performance-index numbers shown in
  // the garage (top speed index, acceleration, handling, nitro 0..100-ish).
  // topKmh is the real in-race top speed used by the physics.
  var CARS = [
    { name: 'LAMBORGHINI HURACÁN', cls: 'B', stars: 4, color: '#f2b705', top: 241.2, acc: 78.1, han: 74.3, nit: 62.0, topKmh: 325, score: 2140 },
    { name: 'MCLAREN 720S', cls: 'B', stars: 4, color: '#ff7a1a', top: 248.6, acc: 81.5, han: 79.2, nit: 66.4, topKmh: 341, score: 2280 },
    { name: 'LAMBORGHINI REVUELTO', cls: 'S', stars: 5, color: '#7b2ff7', top: 259.4, acc: 88.9, han: 71.8, nit: 78.2, topKmh: 350, score: 2610 },
    { name: 'MCLAREN ARTURA', cls: 'A', stars: 4, color: '#2ec4b6', top: 251.9, acc: 84.2, han: 83.5, nit: 70.1, topKmh: 330, score: 2390 },
    { name: 'FERRARI LAFERRARI', cls: 'S', stars: 5, color: '#e5322d', top: 262.8, acc: 92.4, han: 62.6, nit: 71.4, topKmh: 352, score: 2726 },
    { name: 'LAMBORGHINI GALLARDO', cls: 'C', stars: 3, color: '#3ecf5a', top: 226.7, acc: 70.3, han: 68.9, nit: 55.8, topKmh: 309, score: 1980 },
    { name: 'LAMBORGHINI AVENTADOR', cls: 'A', stars: 4, color: '#f4ead3', top: 254.1, acc: 85.7, han: 69.4, nit: 73.9, topKmh: 350, score: 2440 },
    { name: 'MCLAREN 570S', cls: 'C', stars: 3, color: '#19b8d8', top: 229.5, acc: 72.8, han: 76.1, nit: 58.3, topKmh: 328, score: 2030 },
    { name: 'MCLAREN P1', cls: 'S', stars: 5, color: '#22242a', top: 260.3, acc: 90.1, han: 77.6, nit: 80.5, topKmh: 350, score: 2680 },
    { name: 'FERRARI ROMA', cls: 'B', stars: 4, color: '#c0392b', top: 238.9, acc: 76.4, han: 72.2, nit: 60.7, topKmh: 320, score: 2190 },
    { name: 'FERRARI F8 TRIBUTO', cls: 'A', stars: 4, color: '#f2b705', top: 253.3, acc: 86.0, han: 80.8, nit: 69.5, topKmh: 340, score: 2420 },
    { name: 'FERRARI SF90', cls: 'S', stars: 5, color: '#dfe6ee', top: 261.5, acc: 91.2, han: 75.9, nit: 82.6, topKmh: 340, score: 2700 }
  ];
  var MAX_SCORE = 3080;

  // Rivals for the race: name, number, car, colour, pace (target avg km/h).
  var RIVALS = [
    { name: 'SORA TAKAHASHI', num: 65, short: 'ORO', car: 'VALKYR OW-1', cls: 'OPEN-WHEEL', color: '#f2b705', pace: 0 },
    { name: 'MARCO VELLI', num: 16, short: 'MOSS', car: 'SOLARIS LM-H', cls: 'HYPERCAR', color: '#3ecf5a', pace: 0 },
    { name: 'YUKI REN', num: 19, short: 'REN', car: 'BASTION R4', cls: 'GROUP-B RALLY', color: '#e5322d', pace: 0 },
    { name: 'ELENA VOS', num: 41, short: 'VOS', car: 'VANGUARD GT-R', cls: 'GT PROTOTYPE', color: '#2ec4b6', pace: 0 },
    { name: 'DAX KOWALSKI', num: 8, short: 'DAX', car: 'SOLARIS LM-H', cls: 'HYPERCAR', color: '#ff7a1a', pace: 0 }
  ];

  // Finish-run target: the staged Azure Viaduct autopilot drive must
  // produce these measured values (calibrated in work/builder/CALIBRATION.md).
  var FINISH_TARGETS = {
    lapTimes: [41.84, 39.96, 39.09], total: 120.89, best: 39.09, topSpeed: 331,
    gaps: [0.30, 0.75, 1.40, 1.89, 2.89],
    // Autopilot cruise (m/s) = topSpeed cap; per-lap corner multipliers
    // are the calibration knobs (see work/builder/CALIBRATION.md).
    cruise: [91.94, 91.94, 91.94],
    cornerBoost: [1.0548, 1.0210, 1.0604],
    brakeDist: [262, 284, 269]
  };

  // Series points rule: 6 cars, P1 +11 down to P6 +3. Race credits (CR)
  // earned equal the race score: +250 per nailed apex, so a clean
  // 12-apex win earns +3,000 CR.
  var POINTS = [11, 8, 6, 5, 4, 3];

  var api = { PALETTE: PALETTE, CIRCUITS: CIRCUITS, FLOOD: FLOOD, AZURE: AZURE,
    CORNERS: CORNERS, CARS: CARS, MAX_SCORE: MAX_SCORE, RIVALS: RIVALS,
    FINISH_TARGETS: FINISH_TARGETS, POINTS: POINTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BBData = api;
})(typeof window !== 'undefined' ? window : globalThis);
