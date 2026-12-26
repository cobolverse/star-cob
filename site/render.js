// From the game to the numbers the picture programs read: the ships as three tables of
// 192 (THINGS, TURNS, TINTS), the sparks as two of 384, the camera, the sky and the
// instruments. Ships are sorted far to near, so that the nearer is drawn over the farther,
// as a 1993 console did it: there is no depth buffer.
import { KIND } from "./models.js";
import { pretty } from "./kinds.js";

export const MOST = 192, SPARKS = 384;
const things = new Float32Array(MOST * 4), turns = new Float32Array(MOST * 4), tints = new Float32Array(MOST * 4);
const sparkAt = new Float32Array(SPARKS * 4), sparkLook = new Float32Array(SPARKS * 4);
const PLAYER = [1.0, 0.95, 0.82];

/** Where a point lands on the screen, in pixels from the bottom left, or null if behind. */
export function project(cam, w, h, x, y, z) {
  let vx = x - cam.x, vy = y - cam.y, vz = z - cam.z, t;
  t = vx * Math.cos(cam.yaw) - vz * Math.sin(cam.yaw); vz = vz * Math.cos(cam.yaw) + vx * Math.sin(cam.yaw); vx = t;
  t = vy * Math.cos(cam.pitch) - vz * Math.sin(cam.pitch); vz = vz * Math.cos(cam.pitch) + vy * Math.sin(cam.pitch); vy = t;
  t = vx * Math.cos(cam.roll) + vy * Math.sin(cam.roll); vy = vy * Math.cos(cam.roll) - vx * Math.sin(cam.roll); vx = t;
  if (vz < 1) return null;
  return { x: (vx * cam.lens * h / w / vz * 0.5 + 0.5) * w, y: (vy * cam.lens / vz * 0.5 + 0.5) * h, depth: vz };
}

/** The values for one frame, by COBOL name. */
export function frameValues(game, w, h, extra = {}) {
  const list = [], c = game.cam, s = game.ship;
  const add = (kind, o, tint, flash = 0) => list.push({ kind, x: o.x, y: o.y, z: o.z, yaw: o.yaw ?? 0, pitch: o.pitch ?? 0, roll: o.roll ?? 0, size: o.size ?? 1, tint, flash });
  for (const p of game.props) add(p.kind, p, p.tint);
  for (const e of game.enemies) {
    const blink = e.red && Math.floor(game.clock * 6 + e.z) % 2 === 0 ? 0.25 : 0;
    add(e.shape, e, e.tint, Math.max(e.flash, blink));
  }
  if (game.boss) bossParts(game, add);
  for (const p of game.shards) add(KIND.SHARD, p, p.tint);
  for (const b of game.shots) add(KIND.SHOT, { ...b, yaw: game.clock * 9, pitch: game.clock * 7 }, [1, 0.3, 0.2]);
  for (const b of game.bolts) add(KIND.BOLT, { ...b, yaw: Math.atan2(b.vx, b.vz) }, [1, 1, 1]);
  if (s.alive) add(KIND.SHIP, { ...s, yaw: s.vx * 0.006 }, PLAYER, game.hurt > 0.5 ? 0.5 : 0);
  // Far to near. What is behind the camera is left out.
  const seen = list.map((o) => ({ o, d: (o.z - c.z) * Math.cos(c.yaw) + (o.x - c.x) * Math.sin(c.yaw) })).filter((v) => v.d > -6).sort((a, b) => b.d - a.d);
  const keep = seen.slice(Math.max(0, seen.length - MOST));
  things.fill(0); turns.fill(0); tints.fill(0);
  keep.forEach(({ o }, i) => {
    things.set([o.x, o.y, o.z, o.kind], i * 4);
    turns.set([o.yaw, o.pitch, o.roll, o.size], i * 4);
    tints.set([o.tint[0], o.tint[1], o.tint[2], o.flash], i * 4);
  });
  sparkAt.fill(0); sparkLook.fill(0);
  game.sparks.slice(0, SPARKS).forEach((p, i) => {
    sparkAt.set([p.x, p.y, p.z, p.life / p.max], i * 4);
    sparkLook.set([p.colour[0], p.colour[1], p.colour[2], p.size], i * 4);
  });
  const sky = game.sky();
  return {
    "SCREEN-W": w, "SCREEN-H": h, CLOCK: game.clock,
    "CAM-X": c.x, "CAM-Y": c.y, "CAM-Z": c.z, "CAM-ROLL": c.roll, "CAM-PITCH": c.pitch, "CAM-YAW": c.yaw, "CAM-LENS": c.lens,
    "FOG-R": sky.fog[0], "FOG-G": sky.fog[1], "FOG-B": sky.fog[2],
    "TOP-R": sky.top[0], "TOP-G": sky.top[1], "TOP-B": sky.top[2], "GROUND-R": sky.ground[0], "GROUND-G": sky.ground[1], "GROUND-B": sky.ground[2],
    "GRID-R": sky.grid[0], "GRID-G": sky.grid[1], "GRID-B": sky.grid[2], "SUN-R": sky.sun[0], "SUN-G": sky.sun[1], "SUN-B": sky.sun[2],
    THINGS: things, TURNS: turns, TINTS: tints, "SPARK-AT": sparkAt, "SPARK-LOOK": sparkLook,
    ...hud(game, w, h, extra),
  };
}

function bossParts(game, add) {
  const b = game.boss, at = game.bossAt, tint = [0.42, 0.40, 0.52], d = b.dying, wob = d ? Math.sin(game.clock * 30) * d * 0.02 : 0;
  const p = (dx, dy, dz) => ({ x: at.x + dx, y: at.y + dy, z: at.z + dz });
  const fl = b.flash * 0.3;
  add(KIND.FIN, { ...p(13, 2, 2), roll: -0.25 + wob }, [0.55, 0.20, 0.30], fl);
  add(KIND.FIN, { ...p(-13, 2, 2), roll: Math.PI + 0.25 - wob }, [0.55, 0.20, 0.30], fl);
  add(KIND.CORE, { ...p(0, 0, 0), roll: wob }, tint, fl);
  add(KIND.REEL, { ...p(-8.5, 1.5, -6.9), roll: b.spin }, [0.85, 0.72, 0.30], fl);
  add(KIND.REEL, { ...p(8.5, 1.5, -6.9), roll: -b.spin }, [0.85, 0.72, 0.30], fl);
  for (const [x, y] of [[-14, 8], [14, 8], [-14, -8], [14, -8]]) add(KIND.TURRET, { ...p(x, y, -4), yaw: 0 }, [0.32, 0.30, 0.40], fl);
  const angry = b.phase >= 3 ? [1, 0.25, 0.2] : b.phase === 2 ? [1, 0.6, 0.2] : [0.4, 0.9, 1.0];
  add(KIND.EYE, { ...p(0, -3.2, -6.9), roll: game.clock * 0.5 }, angry, fl);
}

const pad = (s, n) => String(s ?? "").replace(/[^\x20-\x7e]/g, (c) => (c === "…" ? "." : "?")).slice(0, n).padEnd(n);
const centre = (s, n) => { s = pad(s, n).trimEnd(); const l = Math.floor((n - s.length) / 2); return pad(" ".repeat(Math.max(0, l)) + s, n); };

function hud(game, w, h, { slow = false, paused = false, title = false } = {}) {
  const s = game.ship, st = game.stats ?? {}, c = game.cam;
  const ret = project(c, w, h, s.x, s.y, s.z + 28) ?? { x: w / 2, y: h / 2 }, ret2 = project(c, w, h, s.x, s.y, s.z + 70) ?? ret;
  // The commit in your sights: the nearest one to the far sight, on the screen.
  let lock = null, best = 26;
  for (const e of game.enemies) {
    if (!e.commit && !e.event) continue;
    const at = project(c, w, h, e.x, e.y, e.z);
    if (!at || e.z < s.z + 6) continue;
    const d = Math.hypot(at.x - ret2.x, at.y - ret2.y);
    if (d < best + 40 / at.depth * 30) { best = d; lock = { e, at }; }
  }
  let label = "", sub = "";
  if (lock) {
    const e = lock.e;
    if (e.commit) { label = `${e.commit.sha} ${e.commit.repo}${e.red ? "  CI FAILED" : ""}`; sub = pretty(e.commit.msg); }
    else if (e.event?.type === "issue") { label = `ISSUE #${e.event.n} ${e.event.repo}`; sub = e.event.title; }
    else if (e.event?.type === "pr") { label = `PULL REQUEST #${e.event.n} ${e.event.repo}`; sub = e.event.title; }
    else if (e.event?.type === "star") label = `A STAR FOR ${e.event.repo}`;
    else if (e.event?.type === "fork") label = `A FORK OF ${e.event.repo}`;
  }
  const b = game.boss, bubble = b && b.shield > 0 ? project(c, w, h, game.bossAt.x, game.bossAt.y, game.bossAt.z) : null;
  const merged = game.counts ? Object.values(game.counts).reduce((a, v) => a + v, 0) - game.counts.broken : 0;
  const stuck = b && b.shield > 0 && game.clock - b.since > 14 && Math.floor(game.clock / 3) % 2 === 0;
  const status = paused ? "PAUSED" : slow ? "EDITING: TIME RUNS AT 0.3" : stuck ? "ITS SHIELD IS A VALUE IN BOSS" : game.counts?.broken ? `${game.counts.broken} BROKEN: CLICK ONE TO REVERT` : "";
  return {
    "SHIELD-NOW": s.shield, "SHIELD-MAX": st.maxShield ?? 60, "HULL-NOW": Math.max(0, s.hull), "HULL-MAX": st.maxHull ?? 100,
    HURT: game.hurt, GLITCH: st.glitch ?? 0,
    "RET-X": ret.x, "RET-Y": ret.y, "RET2-X": ret2.x, "RET2-Y": ret2.y,
    "LOCK-X": lock?.at.x ?? 0, "LOCK-Y": lock?.at.y ?? 0, "LOCK-SIZE": lock ? Math.max(6, Math.min(30, 120 / lock.at.depth * 4)) : 0, "LOCK-RED": lock?.e.red ? 1 : 0,
    "BOSS-ON": b ? 1 : 0, "BOSS-SHIELD-PART": b ? b.shield / 99999 : 0, "BOSS-HULL-PART": b ? b.hull / Math.max(1, b.full) : 0,
    "BUBBLE-X": bubble?.x ?? 0, "BUBBLE-Y": bubble?.y ?? 0, "BUBBLE-R": bubble ? 24 * c.lens * h / 2 / bubble.depth : 0, "BUBBLE-HIT": b?.bubbleHit ?? 0,
    "BANNER-AGE": title ? -1 : game.clock - game.banner.at, FADE: game.state === "dead" || game.state === "won" ? 0.45 : 1, "HUD-ON": title ? 0 : 1,
    "SCORE-TEXT": pad(`SCORE ${String(game.score).padStart(6, "0")}`, 12),
    "INFO-TEXT": pad(`MERGED ${merged}  GUNS ${st.guns ?? 1}`, 22),
    "LABEL-TEXT": centre(label, 40), "LABEL-SUB": centre(sub, 40),
    "BANNER-TEXT": centre(game.banner.text, 24), "BANNER-SUB": centre(game.banner.sub, 40),
    "BOSS-TEXT": centre(b ? (b.shield > 0 ? `ORIGIN  SHIELD ${b.shield}` : `ORIGIN  HULL ${b.hull}`) : "", 30),
    "STATUS-TEXT": centre(title ? "" : status, 30),
  };
}
