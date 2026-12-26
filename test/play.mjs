// node test/play.mjs: plays Star Cob without a screen, with PILOT and BOSS as cobgl compiles
// them for the page. A pilot that only shoots gets to ORIGIN; ORIGIN's shield doesn't fall to
// guns in any reasonable time; BOSS with its shield at 0 does fall. Merging, missing,
// reverting and cherry-picking change what PILOT gives you.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compile, withDial } from "../vendor/cobgl/cobgl.js";
import { buildLevel } from "../site/level.js";
import { Game } from "../site/game.js";
import { frameValues } from "../site/render.js";
import { modelTable } from "../site/models.js";
import { kindOf } from "../site/kinds.js";

const root = new URL("..", import.meta.url).pathname;
const cob = (n) => readFileSync(`${root}cob/${n}.cbl`, "utf8");
const load = (source) => new Function(compile(source, { target: "js" }).code)();
const snapshot = (() => {
  try { return JSON.parse(readFileSync(process.env.LEVEL ?? `${root}data/level.json`, "utf8")); } catch { /* none yet */ }
  const repos = ["cobgl", "cobfront", "ferrobol", "storage-section", "cobls"], words = ["feat: add a thing", "fix: the thing", "docs: explain", "test: check it", "ci: run it", "refactor: tidy", "Merge pull request #4 from x", "perf: faster", "chore: bump"];
  const commits = Array.from({ length: 120 }, (_, i) => {
    const msg = words[(i * 7) % words.length];
    return { repo: repos[Math.floor(i / 5) % repos.length], sha: (0x1000000 + i * 7919).toString(16).slice(-7), at: new Date(Date.UTC(2026, 11, 20 + Math.floor(i / 30), 9, i)).toISOString(), msg, kind: kindOf(msg), ci: i % 9 === 4 ? "fail" : "pass" };
  });
  return { org: "cobolverse", made: "test", commits, events: [{ type: "star", repo: "cobgl", at: commits[20].at }, { type: "release", repo: "cobgl", at: commits[40].at, title: "v1.0.0" }, { type: "issue", repo: "cobls", at: commits[60].at, n: 3, title: "hover" }, { type: "repo", repo: "cobls", at: commits[61].at }] };
})();

assert.ok(modelTable().table.length > 0);
const level = buildLevel(snapshot);
console.log(`level: ${level.things.filter((t) => t.type === "commit").length} commits, ${level.things.length} things, ${level.days.length} days, ${Math.round(level.boss)} long`);

function play(game, seconds, { shoot = true, dodge = true, edit = null } = {}) {
  const dt = 1 / 60;
  game.stop = false;
  for (let t = 0; t < seconds && !game.stop && ["play", "boss", "dying", "winning"].includes(game.state); t += dt) {
    // An autopilot: line up on the nearest enemy ahead.
    const s = game.ship, ahead = game.enemies.filter((e) => e.z > s.z + 8 && !e.mine).sort((a, b) => a.z - b.z)[0];
    let x = 0, y = 0;
    const aim = game.boss && game.state === "boss" ? game.bossAt : ahead;
    if (aim) { x = Math.sign(aim.x - s.x) * Math.min(1, Math.abs(aim.x - s.x) / 3); y = Math.sign(aim.y - s.y) * Math.min(1, Math.abs(aim.y - s.y) / 3); }
    if (dodge) for (const p of game.shots) if (p.z > s.z && p.z < s.z + 20 && Math.hypot(p.x - s.x, p.y - s.y) < 4) x = p.x > s.x ? -1 : 1;
    game.step(dt, { x, y, fire: shoot, boost: false, brake: false });
    edit?.(game);
  }
}

// To ORIGIN, merging what it shoots.
const game = new Game(level);
game.rules.PILOT = load(cob("PILOT"));
game.rules.BOSS = load(cob("BOSS"));
// An invincible test pilot, so the run reaches the end: HULL as high as it goes.
game.rules.PILOT = load(withDial(cob("PILOT"), compile(cob("PILOT"), { target: "js" }).dials.find((d) => d.name === "HULL"), 9999));
game.fresh.PILOT.add("HULL");
play(game, 300, { edit: (g) => { if (g.boss?.arrived) g.stop = true; } });
const h = game.history;
console.log(`reached ${game.state} at ${Math.round(game.ship.z)}: merged ${h.merged}, missed ${h.missed}, hull ${Math.round(game.ship.hull)}, score ${game.score}, counts ${JSON.stringify(game.counts)}`);
assert.equal(game.state, "boss", "an autopilot gets to ORIGIN");
assert.ok(h.merged > 20, "and merges commits on the way");
const st = game.stats;
assert.ok(st.power > 10, `feats add power (${st.power})`);

// Revert and cherry-pick.
const broken = h.entries.find((e) => e.merged && e.ci === "fail");
if (broken) {
  const before = game.counts.broken;
  assert.ok(game.revert(broken.id));
  assert.equal(game.counts.broken, before - 1, "a revert takes a broken commit out");
  assert.equal(game.revert(broken.id), false, "only once");
}
// Make sure something got past, then cherry-pick it.
let missed = h.entries.find((e) => !e.merged);
if (!missed) { missed = game.remember({ id: "test@0000000", sha: "0000000", repo: "test", msg: "fix: a missed one", kind: "fix", ci: "pass", merged: false, reverted: false }); h.missed++; }
const merged = h.merged + h.picks;
assert.ok(game.cherryPick(missed.id));
assert.equal(h.merged + h.picks, merged + 1, "a cherry-pick merges a missed commit");
assert.equal(game.cherryPick(missed.id), false, "only once");
assert.equal(game.revert(h.entries.find((e) => e.merged && e.ci !== "fail").id), false, "a green commit can't be reverted");

// Values for the picture are all numbers.
const values = frameValues(game, 432, 270);
for (const [k, v] of Object.entries(values)) assert.ok(typeof v === "string" || ArrayBuffer.isView(v) || Number.isFinite(v), `${k} is ${v}`);

// Shooting ORIGIN's shield: a minute takes off a little.
play(game, 90);
const b = game.boss;
console.log(`after 90 seconds of shooting: shield ${b.shield}, hull ${b.hull}, phase ${b.phase}`);
assert.ok(b.shield > 95000 && b.shield < 99999, "guns barely scratch it");
// Now edit BOSS-SHIELD to 0, as a player would.
const dial = compile(cob("BOSS"), { target: "js" }).dials;
assert.equal(dial.find((d) => d.name === "BOSS-SHIELD").max, null, "BOSS-SHIELD has no slider: it has to be typed");
const zero = cob("BOSS").replace(/(01 BOSS-SHIELD +PIC 9\(5\) VALUE )99999\./, "$10.");
assert.notEqual(zero, cob("BOSS"));
game.rules.BOSS = load(zero);
game.fresh.BOSS.add("SHIELD");
play(game, 120);
console.log(`after the edit: ${game.state}, shield ${b.shield}, hull ${b.hull}, score ${game.score}`);
assert.ok(["winning", "won"].includes(game.state), "with no shield, ORIGIN goes down");

// A plain pilot, no edits, can die.
const plain = new Game(level);
plain.rules.PILOT = load(cob("PILOT")); plain.rules.BOSS = load(cob("BOSS"));
play(plain, 400, { dodge: false });
console.log(`plain pilot: ${plain.state} at ${Math.round(plain.ship.z)} of ${Math.round(level.boss)}, merged ${plain.history.merged}`);

// A checkpoint: after a day's gate, going on starts there, with the history kept.
const cp = new Game(level);
cp.rules.PILOT = load(cob("PILOT")); cp.rules.BOSS = load(cob("BOSS"));
cp.fresh.PILOT.add("HULL");
cp.rules.PILOT = load(withDial(cob("PILOT"), compile(cob("PILOT"), { target: "js" }).dials.find((d) => d.name === "HULL"), 9999));
play(cp, 300, { edit: (g) => { if (g.checkpoint) g.stop = true; } });
assert.ok(cp.checkpoint, "the first day's gate is a checkpoint");
const rows = cp.history.rows.length, where = cp.checkpoint;
cp.reset({ from: where });
assert.equal(cp.history.rows.length, rows, "the history is kept");
assert.ok(Math.abs(cp.ship.z - where.z) < 30, "and you start at the gate");
play(cp, 5);
assert.equal(cp.state, "play");
console.log(`checkpoint: ${where.name} at ${Math.round(where.z)}`);

// Going down stops the history: what flies past a wreck isn't missed.
const before = cp.history.rows.length;
cp.ship.hull = 0;
play(cp, 6, { shoot: false });
assert.ok(["dying", "dead"].includes(cp.state), cp.state);
assert.equal(cp.history.rows.length, before, "no misses after you are down");
console.log("play: ok");
