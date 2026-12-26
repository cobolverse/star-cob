// The shapes, as the 90s made them: each part is a handful of points, and the part is the
// smallest solid that holds them all (its convex hull), so every face is flat and points
// out. Parts are drawn in the order they are listed, back to front, as a painter would.
//
// A hue is a paint number that HULLS understands: 1 the thing's own colour, 2 dark trim,
// 3 glass, 4 a light in the thing's colour, 5 bare metal, 6 white-hot, 7 warning red,
// 8 orange paint.

export const CORNERS = 288, ROWS = 32;
export const KIND = {
  SHIP: 1, BOLT: 2, SHOT: 3, DART: 4, WRENCH: 5, FLYWHEEL: 6, CUBE: 7, PAGE: 8, GEAR: 9, PRISM: 10, CARRIER: 11, PEBBLE: 12,
  MINE: 13, GATE: 14, STAR: 15, TOWER: 16, FORK: 17, MONOLITH: 18, CORE: 20, REEL: 21, TURRET: 22, EYE: 23, FIN: 24, SHARD: 25, ROCKET: 26,
};

/* ---- the convex hull of a few points: try every plane through three of them */
function hull(points) {
  const faces = new Map(), eps = 1e-6;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const n = points.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    let nv = cross(sub(points[j], points[i]), sub(points[k], points[i]));
    const len = Math.hypot(...nv);
    if (len < eps) continue;
    nv = nv.map((v) => v / len);
    let d = dot(nv, points[i]), above = 0, below = 0;
    for (const p of points) { const s = dot(nv, p) - d; if (s > 1e-5) above++; else if (s < -1e-5) below++; }
    if (above && below) continue;
    if (above) { nv = nv.map((v) => -v); d = -d; }                 // the others are behind the face
    const key = [...nv, d].map((v) => Math.round(v * 1e4)).join();
    if (!faces.has(key)) faces.set(key, { nv, on: points.filter((p) => Math.abs(dot(nv, p) - d) <= 1e-5) });
  }
  const tris = [];
  for (const { nv, on } of faces.values()) {
    const c = on.reduce((s, p) => [s[0] + p[0] / on.length, s[1] + p[1] / on.length, s[2] + p[2] / on.length], [0, 0, 0]);
    const u = sub(on[0], c), ul = Math.hypot(...u), uu = u.map((v) => v / ul), vv = cross(nv, uu);
    const ring = [...new Map(on.map((p) => [p.map((v) => v.toFixed(5)).join(), p])).values()]
      .sort((a, b) => Math.atan2(dot(sub(a, c), vv), dot(sub(a, c), uu)) - Math.atan2(dot(sub(b, c), vv), dot(sub(b, c), uu)));
    for (let t = 1; t + 1 < ring.length; t++) {
      const tri = [ring[0], ring[t], ring[t + 1]];
      if (dot(cross(sub(tri[1], tri[0]), sub(tri[2], tri[0])), nv) < 0) tri.reverse();
      tris.push(tri);
    }
  }
  // Big faces first doesn't matter inside one convex part: only one side of it ever shows.
  return tris;
}

/* ---- ways to make points */
const box = (x, y, z, w, h, d) => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [x + a * w / 2, y + b * h / 2, z + c * d / 2])));
/** A ring of `n` points round the z axis at depth z, or round `axis`. */
const ring = (n, r, z, { axis = "z", turn = 0, x = 0, y = 0, rx = r } = {}) => Array.from({ length: n }, (_, i) => {
  const a = turn + (i / n) * Math.PI * 2, u = Math.cos(a) * rx, v = Math.sin(a) * r;
  return axis === "z" ? [x + u, y + v, z] : axis === "x" ? [z, y + v, x + u] : [x + u, z, y + v];
});
const tube = (n, r, z0, z1, o = {}) => [...ring(n, r, z0, o), ...ring(n, r, z1, o)];
const cone = (n, r, z0, z1, o = {}) => [...ring(n, r, z0, o), o.axis === "x" ? [z1, o.y ?? 0, o.x ?? 0] : o.axis === "y" ? [o.x ?? 0, z1, o.y ?? 0] : [o.x ?? 0, o.y ?? 0, z1]];
const mirror = (pts) => pts.map(([x, y, z]) => [-x, y, z]);
const at = (pts, dx, dy, dz) => pts.map(([x, y, z]) => [x + dx, y + dy, z + dz]);
const spin = (pts, a, axis = "y") => pts.map(([x, y, z]) => {
  const c = Math.cos(a), s = Math.sin(a);
  return axis === "y" ? [x * c + z * s, y, z * c - x * s] : axis === "z" ? [x * c - y * s, x * s + y * c, z] : [x, y * c - z * s, y * s + z * c];
});
const part = (hue, pts) => ({ hue, pts });
const pair = (hue, pts) => [part(hue, pts), part(hue, mirror(pts))];

/* ---- the shapes */
const SHAPES = {
  // COB-1: a flat card of a fuselage on one straight wing between two engine pods.
  [KIND.SHIP]: [
    part(1, box(0, 0.0, -0.15, 4.0, 0.12, 1.0)),
    part(1, [[0, 0.05, 2.7], [0.55, 0.05, 0.4], [-0.55, 0.05, 0.4], [0.42, 0.28, -1.2], [-0.42, 0.28, -1.2], [0.42, -0.22, -1.3], [-0.42, -0.22, -1.3], [0, -0.2, 0.6], [0, 0.32, 0.2], [0, 0.42, -1.6], [0, -0.3, -1.8]]),
    part(3, [[0, 0.5, 0.3], [0.24, 0.24, 0.95], [-0.24, 0.24, 0.95], [0.28, 0.26, -0.25], [-0.28, 0.26, -0.25], [0, 0.18, 1.4], [0, 0.36, -0.55]]),
    ...pair(5, [...ring(4, 0.4, 0.2, { x: 2.05, turn: Math.PI / 4 }), ...ring(4, 0.26, -1.5, { x: 2.05, turn: Math.PI / 4 }), [2.05, 0, 2.3]]),
    ...pair(6, [...ring(4, 0.2, -1.55, { x: 2.05, turn: Math.PI / 4 }), [2.05, 0, -1.35]]),
    part(8, [[0, 0.3, -0.7], [0, 0.32, -1.75], [0, 1.15, -1.75], [0, 1.1, -1.35], [0.06, 0.3, -1.2], [-0.06, 0.3, -1.2]]),
  ],
  [KIND.BOLT]: [part(6, [...ring(4, 0.12, 0), [0, 0, 2.4], [0, 0, -2.4]])],
  [KIND.SHOT]: [part(7, [[0.45, 0, 0], [-0.45, 0, 0], [0, 0.45, 0], [0, -0.45, 0], [0, 0, 0.45], [0, 0, -0.45]])],
  // feat: an arrowhead
  [KIND.DART]: [
    part(2, [[0, 0, 2.4], [1.6, 0, -1.4], [-1.6, 0, -1.4], [0, 0.55, -0.9], [0, -0.35, -1.0]]),
    part(4, [[0, 0.56, -0.9], [0.35, 0.2, -1.2], [-0.35, 0.2, -1.2], [0, 0.25, 0.4]]),
    ...pair(1, [[1.6, 0, -1.4], [1.0, 0, 0.1], [1.25, 0.9, -1.6], [1.2, 0.05, -1.5]]),
  ],
  // fix: a spanner with two jaws
  [KIND.WRENCH]: [
    part(5, box(0, 0, -0.6, 0.7, 0.5, 2.6)),
    ...pair(1, box(0.65, 0, 1.2, 0.5, 0.6, 1.4)),
    part(4, box(0, 0, 0.75, 0.8, 0.35, 0.3)),
  ],
  // perf: a flywheel on edge
  [KIND.FLYWHEEL]: [
    part(1, tube(10, 1.7, -0.3, 0.3)),
    part(4, tube(10, 0.55, -0.45, 0.45, { turn: 0.3 })),
  ],
  // test: a cube with a light in every corner
  [KIND.CUBE]: [
    part(1, box(0, 0, 0, 2, 2, 2)),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => part(4, box(a * 1.0, b * 1.0, -1.05, 0.45, 0.45, 0.2))),
  ],
  // docs: a sheet of paper, folded
  [KIND.PAGE]: [
    part(5, [[-1.2, 0, -1.6], [1.2, 0, -1.6], [-1.2, 0.08, 1.6], [0.6, 0.08, 1.6], [1.2, 0.08, 1.0], [-1.2, 0.0, 1.6], [1.2, 0, 1.0]]),
    part(1, [[0.6, 0.1, 1.6], [1.2, 0.1, 1.0], [0.6, 0.45, 1.0]]),
  ],
  // ci: a gear of eight teeth
  [KIND.GEAR]: [
    part(1, tube(8, 1.3, -0.35, 0.35)),
    ...Array.from({ length: 4 }, (_, i) => part(2, spin(box(0, 0, 0, 3.3, 0.5, 0.55), (i * Math.PI) / 4, "z"))),
    part(4, tube(6, 0.45, -0.5, 0.5)),
  ],
  // refactor: two pyramids, one turned
  [KIND.PRISM]: [
    part(1, [[0, 1.6, 0], [1.4, -0.8, 0.8], [-1.4, -0.8, 0.8], [0, -0.8, -1.6]]),
    part(4, [[0, -1.6, 0.2], [1.0, 0.6, -0.4], [-1.0, 0.6, -0.4], [0, 0.6, 1.2]]),
  ],
  // merge: a carrier, the pull request that brought the commits in
  [KIND.CARRIER]: [
    ...pair(2, [[1.2, 0, -2.2], [3.4, 0, -2.6], [3.4, 0.15, -1.4], [1.2, 0.15, 0.6], [1.2, -0.1, 0.4], [3.4, -0.1, -1.5]]),
    part(1, [...ring(6, 1.2, -2.6, { rx: 1.4 }), ...ring(6, 1.0, 1.8, { rx: 1.2 }), [0, 0, 3.4]]),
    part(4, [...ring(6, 0.7, -2.7), ...ring(6, 0.5, -2.62)]),
    part(5, box(0, 1.25, -0.5, 0.6, 0.5, 1.8)),
  ],
  // chore: a pebble
  [KIND.PEBBLE]: [part(1, [[1.3, 0.2, 0], [-1.2, -0.1, 0.3], [0.1, 1.2, -0.2], [0.2, -1.1, 0.1], [0, 0.1, 1.4], [-0.2, 0, -1.3], [0.8, 0.7, 0.8], [-0.7, -0.6, -0.8]])],
  // an issue: a spiked mine
  [KIND.MINE]: [
    part(2, [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.6, 0.6, 0.6], [-0.6, -0.6, -0.6], [0.6, -0.6, 0.6], [-0.6, 0.6, -0.6], [0.6, 0.6, -0.6], [-0.6, -0.6, 0.6], [-0.6, 0.6, 0.6], [0.6, -0.6, -0.6]].map((p) => p.map((v) => v * 1.1))),
    ...[[2, 0, 0], [-2, 0, 0], [0, 2, 0], [0, -2, 0], [0, 0, -2]].map((tip) => part(7, [tip, ...[[0, 0], [1, 0], [0, 1]].map(() => null)].filter(Boolean).concat(
      tip[0] ? [[0, 0.35, 0.35], [0, -0.35, 0.35], [0, 0, -0.45]] : tip[1] ? [[0.35, 0, 0.35], [-0.35, 0, 0.35], [0, 0, -0.45]] : [[0.35, 0.35, 0], [-0.35, 0.35, 0], [0, -0.45, 0]]))),
  ],
  // a release: a gate of six beams to fly through
  [KIND.GATE]: Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6, b = ((i + 1) / 6) * Math.PI * 2 + Math.PI / 6, r = 9;
    const p = [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(b) * r, Math.sin(b) * r]];
    return part(i % 2 ? 4 : 1, p.flatMap(([x, y]) => [[x * 1.08, y * 1.08, -0.6], [x * 1.08, y * 1.08, 0.6], [x * 0.92, y * 0.92, -0.6], [x * 0.92, y * 0.92, 0.6]]));
  }),
  // a star someone gave a repository
  [KIND.STAR]: [
    part(4, [...ring(5, 1.5, 0, { turn: Math.PI / 2 }), [0, 0, 0.5], [0, 0, -0.5]]),
    part(4, [...ring(5, 0.75, 0, { turn: Math.PI / 2 + Math.PI / 5 }).map(([x, y]) => [x * 1.6, y * 1.6, 0]), [0, 0, 0.35], [0, 0, -0.35]]),
  ],
  // a new repository: a tower on the ground
  [KIND.TOWER]: [
    part(2, box(0, 14, 0, 7, 28, 7)),
    part(1, [...box(0, 28.6, 0, 8, 1.2, 8)]),
    part(4, box(0, 31, 0, 0.6, 5, 0.6)),
  ],
  // a fork: a branch that went its own way
  [KIND.FORK]: [
    part(5, box(0, 0, -1.2, 0.5, 0.5, 1.8)),
    part(1, [[0, 0, -0.4], [0.25, 0, -0.4], [1.4, 0, 1.6], [1.0, 0, 1.8], [0, 0.25, -0.4], [1.2, 0.25, 1.7]]),
    part(1, [[0, 0, -0.4], [-0.25, 0, -0.4], [-1.4, 0, 1.6], [-1.0, 0, 1.8], [0, 0.25, -0.4], [-1.2, 0.25, 1.7]]),
  ],
  // the ground's landmarks: punch cards on edge
  [KIND.MONOLITH]: [part(5, [...box(0, 9, 0, 0.8, 18, 7.4), [0, 18.0, 3.0], [0, 18.4, 2.4]])],
  // ORIGIN, the guardian of main, in parts
  [KIND.CORE]: [
    part(2, [...box(0, 0, 0, 30, 16, 12), ...box(0, 0, 0, 26, 20, 10)]),
    part(1, box(0, 0, -6.3, 24, 12, 0.6)),
    part(5, [...box(0, 10.4, 1, 10, 1.2, 6)]),
  ],
  [KIND.REEL]: [
    part(5, tube(10, 4.2, -0.5, 0.5)),
    part(1, tube(6, 1.6, -0.8, 0.8)),
    ...[0, 1, 2].map((i) => part(2, spin(box(0, 2.6, -0.85, 1.3, 1.6, 0.2), (i * Math.PI * 2) / 3, "z"))),
  ],
  [KIND.TURRET]: [
    part(2, box(0, 0, 0, 3, 2.4, 3)),
    part(5, tube(6, 0.45, -1.4, -4.4)),
    part(4, box(0, 0.7, -1.45, 1.6, 0.5, 0.2)),
  ],
  [KIND.EYE]: [part(4, [...ring(8, 2.6, 0), [0, 0, -1.6], [0, 0, 0.6]])],
  [KIND.FIN]: [part(1, [[0, 0, -4], [0, 0, 5], [7, 0.4, -6], [7, 0.4, -1], [0, 0.8, -3], [0, 0.8, 4], [7, 0.9, -5.5]])],
  [KIND.SHARD]: [part(1, [[0, 0.6, 0], [0.5, -0.3, 0.3], [-0.5, -0.3, 0.3], [0, -0.2, -0.6]])],
  [KIND.ROCKET]: [part(7, [...ring(5, 0.5, -0.9), [0, 0, 1.4]]), part(6, [...ring(5, 0.3, -1.0), ...ring(5, 0.2, -1.4)])],
};

/** Every shape as the MODEL table: ROWS kinds of CORNERS corners, each x, y, z and hue. */
export function modelTable() {
  const table = new Float32Array(ROWS * CORNERS * 4), sizes = {};
  for (const [kind, parts] of Object.entries(SHAPES)) {
    let i = 0;
    for (const { hue, pts } of parts) for (const tri of hull(pts)) for (const p of tri) {
      if (i >= CORNERS) throw new Error(`shape ${kind} has more than ${CORNERS / 3} triangles`);
      table.set([p[0], p[1], p[2], hue], (kind * CORNERS + i) * 4);
      i++;
    }
    sizes[kind] = i / 3;
  }
  return { table, sizes };
}
