import { compile, withDial, CobolError } from "./cobgl/cobgl.js";
import { createStage } from "./cobgl/stage.js";
import { editor } from "./editor.js";
import { PROGRAMS, passes } from "./programs.js";
import { cpuProgram } from "./cpu.js";
import { readCut, writeCut } from "./cut.js";
import { modelTable } from "./models.js";
import { buildLevel } from "./level.js";
import { Game } from "./game.js";
import { frameValues } from "./render.js";
import { createHistory, drawStats } from "./history.js";
import { startSound, setSound, soundOn, sfx, startMusic, stopMusic } from "./sfx.js";

const $ = (s) => document.querySelector(s);
const text = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.text(); };
const SLOW = 0.3, W = 432, H = 270;           // the console's own resolution, 16 by 10

const original = Object.fromEntries(await Promise.all(PROGRAMS.map(async ({ name }) => [name, await text(`cob/${name}.cbl`)])));
const books = { CAMERA: await text("cob/CAMERA.cpy") };
const sources = { ...original }, running = { ...original };
const level = buildLevel(JSON.parse(await text("data/level.json")));
const { table: MODEL } = modelTable();
$("#title-count").textContent = `the last ${level.commits.length} commits`;

/* ---- the stage */
let stage = null;
try { stage = createStage($("#screen"), { books, pixelRatio: 1, size: [W, H] }); }
catch { sorry("This browser has no WebGL 2, so the COBOL has no graphics card to run on. You can still read and edit it."); }
function sorry(message) { $("#sorry").textContent = message; $("#sorry").hidden = false; }

/* ---- the rules, on the CPU */
const cpu = {};
async function run(name, source) {
  try {
    const p = PROGRAMS.find((x) => x.name === name);
    if (p.js) {
      const made = await cpuProgram(name, source);
      if (sources[name] !== source) return null;
      // A VALUE that changed for HULL, SHIELD, BOSS-SHIELD or BOSS-HULL is what you have now.
      const was = cpu[name]?.dials ?? [];
      for (const d of made.dials) {
        const old = was.find((x) => x.name === d.name);
        const item = { HULL: "HULL", SHIELD: "SHIELD", "BOSS-SHIELD": "SHIELD", "BOSS-HULL": "HULL" }[d.name];
        if (item && old && old.value !== d.value) for (const g of [game, demo]) g?.fresh[name].add(item);
      }
      cpu[name] = made;
      for (const g of [game, demo]) if (g) g.rules[name] = made;
    } else if (stage) {
      const { ok, error } = stage.edit(passes({ ...running, [name]: source }));
      if (!ok) return error;
    } else compile(source, { books, memory: true });
  } catch (e) {
    return { message: e.message, line: e instanceof CobolError ? e.line : 0, file: e.file };
  }
  if (running[name] !== source) edits++;
  running[name] = source;
  return null;
}
for (const { name, js } of PROGRAMS) if (js) cpu[name] = await cpuProgram(name, original[name]);
if (stage) { const { ok, error } = stage.edit(passes(original)); if (!ok) sorry(`${error.file} line ${error.line}: ${error.message}`); }

/* ---- the game, and a demo of it behind the title */
let game = null, demo = null, edits = 0, base = null, startedAt = 0, mode = "title", paused = false;
const rules = (g) => { g.rules.PILOT = cpu.PILOT; g.rules.BOSS = cpu.BOSS; return g; };
function newDemo() { demo = rules(new Game(level, { seed: `demo ${Math.random()}` })); demo.demo = true; }
newDemo();
const graph = createHistory($("#graph"), {
  onPick: (id) => { if (game?.cherryPick(id)) { sfx("picked"); after(); } },
  onRevert: (id) => { if (game?.revert(id)) { sfx("reverted"); after(); } },
});
function after() { graph.draw(game.history, true); counts(); }
function counts() {
  const h = game.history, picked = h.picks, n = h.merged + picked;
  $("#history-count").textContent = n || h.missed ? `${n} merged${picked ? ` (${picked} picked)` : ""} · ${h.entries.filter((e) => !e.merged).length} unmerged · ${h.reverts} reverted` : "Nothing merged yet. Shoot a commit to merge it.";
}
function start({ from = null } = {}) {
  startSound();
  const keep = from && game ? game.history : null;
  game = rules(new Game(level));
  if (from) { game.history = keep; game.reset({ from }); game.counts = game.count(); }
  base = null;
  mode = "play"; paused = false; startedAt = performance.now();
  $("#title").hidden = true; $("#end").hidden = true; $("#paused").hidden = true;
  graph.draw(game.history); counts();
  startMusic({ boss: from?.z === "boss" });
  callBoss(false);
  $("#screen").focus();
}
$("#start").onclick = () => start();
$("#again").onclick = () => start();
let lastCheckpoint = null;
$("#retry-boss").onclick = () => start({ from: lastCheckpoint });

/* ---- input: keys and a gamepad */
const down = new Set();
const typing = (e) => e.target.closest?.("textarea, input, select");
addEventListener("keydown", (e) => {
  if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (mode === "title" && (k === "enter" || (k === " " && document.activeElement === $("#screen")))) { start(); e.preventDefault(); return; }
  if (k === "p" || k === "escape") { if (mode === "play") pause(!paused); e.preventDefault(); return; }
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(k) && !e.target.closest("button, a")) e.preventDefault();
  down.add(k);
});
addEventListener("keyup", (e) => down.delete(e.key.toLowerCase()));
addEventListener("blur", () => { down.clear(); if (mode === "play" && !paused) pause(true); });
document.addEventListener("visibilitychange", () => { if (document.hidden && mode === "play") pause(true); });
$("#screen").addEventListener("pointerdown", () => { $("#screen").focus(); if (paused) pause(false); });
$("#paused").addEventListener("pointerdown", () => pause(false));
function pause(yes) {
  paused = yes; $("#paused").hidden = !yes; $("#pause").textContent = yes ? "Go on" : "Pause";
  if (!yes) $("#screen").focus();
}
$("#pause").onclick = () => { if (mode === "play") pause(!paused); };
// A touch screen: hold the picture and drag to fly; it fires while you hold.
let touch = null;
$("#screen").addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") return; touch = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; $("#screen").setPointerCapture(e.pointerId); e.preventDefault(); });
$("#screen").addEventListener("pointermove", (e) => { if (touch?.id === e.pointerId) { touch.x = e.clientX; touch.y = e.clientY; } });
for (const n of ["pointerup", "pointercancel"]) $("#screen").addEventListener(n, (e) => { if (touch?.id === e.pointerId) touch = null; });
$("#screen").style.touchAction = "none";
function input() {
  const any = (...ks) => ks.some((k) => down.has(k));
  let x = (any("arrowright", "d") ? 1 : 0) - (any("arrowleft", "a") ? 1 : 0), y = (any("arrowup", "w") ? 1 : 0) - (any("arrowdown", "s") ? 1 : 0);
  let fire = any(" ", "j", "k", "z"), boost = any("shift"), brake = any("x", "c");
  for (const pad of navigator.getGamepads?.() ?? []) {
    if (!pad) continue;
    const [ax, ay] = pad.axes;
    if (Math.abs(ax) > 0.15) x = ax;
    if (Math.abs(ay) > 0.15) y = -ay;
    const b = (i) => pad.buttons[i]?.pressed;
    if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = 1; if (b(13)) y = -1;
    fire ||= b(0) || b(2); boost ||= b(7) || b(5); brake ||= b(6) || b(4);
    if (b(9) && mode === "title") start();
  }
  if (touch) { x = (touch.x - touch.x0) / 40; y = -(touch.y - touch.y0) / 40; fire = true; }
  return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), fire, boost, brake };
}

/** The demo flies itself: line up on whatever is next, and shoot. */
function autopilot(g) {
  const s = g.ship, next = g.enemies.filter((e) => e.z > s.z + 10 && !e.mine).sort((a, b) => a.z - b.z)[0];
  const aim = g.boss ? g.bossAt : next ?? { x: Math.sin(g.clock * 0.4) * 10, y: 14 };
  return { x: Math.max(-1, Math.min(1, (aim.x - s.x) / 4)), y: Math.max(-1, Math.min(1, (aim.y - s.y) / 4)), fire: !!next || !!g.boss, boost: false, brake: false };
}

/* ---- one frame */
let before = performance.now(), failing = "", lastStats = "";
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(1 / 20, (now - before) / 1000);
  before = now;
  try { tick(dt); failing = ""; }
  catch (e) { if (failing !== e.message) { failing = e.message; say(e.message, true); console.error(e); } }
}
function editingNow() { return $("#code").contains(document.activeElement) && document.activeElement.matches("textarea, input[type=range]"); }
function tick(dt) {
  const g = mode === "title" ? demo : game, slow = mode === "play" && editingNow();
  if (!(mode === "play" && paused)) g.step(dt * (slow ? SLOW : 1), mode === "title" ? autopilot(g) : input());
  if (mode === "title" && (g.state === "dead" || g.state === "won" || g.ship.z > level.boss + 400)) newDemo();
  if (mode === "play") react(g);
  if (stage) {
    stage.frame({ ...frameValues(g, W, H, { slow, paused: mode === "play" && paused, title: mode === "title" }), MODEL });
  }
}
/** What the page does about what just happened in the game. */
function react(g) {
  {
    if (!base && g.stats) base = { ...g.stats };
    for (const l of g.log) {
      if (l.what === "history" || l.what === "merged" || l.what === "broken" || l.what === "missed") { after(); }
      if (l.what === "merged") sfx(l.how === "pick" ? "picked" : "merged");
      else if (["fire", "enemy-fire", "boss-fire", "ding", "bubble", "hurt", "broken", "star", "gate", "boss", "shield-down", "shield-up", "dead", "won"].includes(l.what)) sfx(l.what);
      else if (l.what === "boom") sfx("boom", { big: l.big });
      if (l.what === "boss") { startMusic({ boss: true }); callBoss(true); }
      if (l.what === "won" || l.what === "dead") stopMusic();
    }
    const shown = JSON.stringify(g.stats);
    if (shown !== lastStats) { lastStats = shown; drawStats($("#stats"), g.stats, base); }
    if ((g.state === "dead" || g.state === "won") && $("#end").hidden) end(g);
  }
}

function callBoss(on) { for (const b of $("#tabs").children) b.classList.toggle("call", on && b.dataset.name === "BOSS"); }
function end(g) {
  const won = g.state === "won", h = g.history, secs = Math.round((performance.now() - startedAt) / 1000);
  mode = "over";
  callBoss(false);
  $("#end").classList.toggle("lost", !won);
  $("#end-title").textContent = won ? "MAIN IS GREEN" : "HULL BREACH";
  $("#end-what").textContent = won ? `ORIGIN is down. ${edits ? `You changed the COBOL ${edits} time${edits > 1 ? "s" : ""} on the way.` : "You did it without changing a line of COBOL."}` : g.boss ? "ORIGIN got you. Its shield is in BOSS, if you want to read it." : "COB-1 went down in the history. PILOT holds its HULL.";
  const rows = [["Score", g.score.toLocaleString("en-US")], ["Shot and merged", h.merged], ["Cherry-picked", h.picks], ["Reverted", h.reverts], ["Got past you", h.entries.filter((e) => !e.merged).length],
    ["Broken commits left", g.counts.broken], ["Edits to the COBOL", edits], ["Time", `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`]];
  $("#end-stats").innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
  lastCheckpoint = g.checkpoint;
  $("#retry-boss").hidden = !g.checkpoint || won;
  $("#retry-boss").textContent = g.checkpoint?.z === "boss" ? "Try ORIGIN again" : g.checkpoint ? `Go on from ${g.checkpoint.name}` : "";
  $("#end").hidden = false;
  $("#again").focus();
}

/* ---- the code */
let open = "PILOT", dialsOf = "", dialsNow = [];
const page = editor($("#src"), { label: "COBOL source", onChange: changed });
function say(message, bad = false) { $("#said").textContent = message; $("#said").className = bad ? "bad" : ""; }
async function changed(source) {
  const name = open;
  sources[name] = source;
  const start = performance.now(), wrong = await run(name, source);
  if (sources[name] !== source) return;
  mine();
  if (name !== open) return;
  if (wrong) {
    page.mark(wrong.file === name || !wrong.file ? wrong.line : 0);
    say(`${wrong.line ? `Line ${wrong.line}: ` : ""}${wrong.message} The last version that worked is still running.`, true);
    sfx("bad-edit");
  } else {
    page.mark(0);
    say(source === original[name] ? "This is the original." : `Compiled in ${Math.max(1, Math.round(performance.now() - start))} ms and running.`);
    sfx("edit");
    drawDials();
  }
}
function mine() {
  for (const b of $("#tabs").children) b.classList.toggle("mine", sources[b.dataset.name] !== original[b.dataset.name]);
  $("#undo").disabled = sources[open] === original[open];
}
function drawDials() {
  let dials = [];
  try { dials = compile(running[open], PROGRAMS.find((p) => p.name === open).js ? { target: "js" } : { books, memory: true, dials: true }).dials.filter((d) => d.min !== null && d.max !== null); } catch { return; }
  const shape = open + dials.map((d) => [d.name, d.min, d.max]).join();
  if (shape !== dialsOf) {
    dialsOf = shape;
    $("#dials").replaceChildren(...dials.map((d) => {
      const label = document.createElement("label"), out = document.createElement("output"), input = document.createElement("input");
      input.type = "range"; input.min = d.min; input.max = d.max; input.step = d.type === "int" ? 1 : (d.max - d.min) / 400; input.dataset.name = d.name;
      input.addEventListener("input", () => {
        const now = dialsNow.find((x) => x.name === d.name);
        if (!now || page.waiting) return;
        page.set(withDial(running[open], now, +input.value), { keep: true });
        changed(page.text);
      });
      label.append(d.name, out, input);
      return label;
    }));
  }
  dialsNow = dials;
  for (const d of dials) {
    const input = $(`#dials input[data-name="${CSS.escape(d.name)}"]`);
    if (document.activeElement !== input) input.value = d.value;
    input.previousElementSibling.textContent = d.type === "int" ? d.value : (+d.value).toFixed(2).replace(/\.?0+$/, "");
  }
}
function show(name) {
  page.flush();
  open = name;
  for (const b of $("#tabs").children) { b.setAttribute("aria-selected", b.dataset.name === name); b.tabIndex = b.dataset.name === name ? 0 : -1; }
  $("#what").textContent = PROGRAMS.find((x) => x.name === name).what;
  page.set(sources[name]);
  mine();
  if (sources[name] !== running[name]) changed(sources[name]);
  else { say(`${sources[name].trimEnd().split("\n").length} lines of COBOL. Change any of them.`); drawDials(); }
  const at = sources[name].split("\n").findIndex((l) => /Change these while it plays/.test(l));
  if (at > 0) page.show(at + 6);
}
$("#tabs").replaceChildren(...PROGRAMS.map(({ name }) => {
  const b = document.createElement("button");
  b.type = "button"; b.role = "tab"; b.dataset.name = name; b.textContent = name;
  b.onclick = () => show(name);
  return b;
}));
$("#tabs").addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  const all = [...$("#tabs").children], next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length];
  next.focus(); next.click();
});
$("#undo").onclick = () => { page.set(original[open], { keep: true }); changed(original[open]); };
async function share() {
  page.flush();
  const mineNow = Object.fromEntries(Object.entries(running).filter(([n, s]) => s !== original[n]));
  const url = new URL(location.href);
  url.hash = Object.keys(mineNow).length ? await writeCut(mineNow) : "";
  try { await navigator.clipboard.writeText(url.href); say(Object.keys(mineNow).length ? "Copied. The link holds your COBOL." : "Copied. You haven't changed anything yet, so it opens the original."); }
  catch { history.replaceState?.(null, "", url.href); say("The link is in the address bar now."); }
}
$("#share").onclick = share;
$("#end-share").onclick = share;

/* ---- the bar */
$("#mute").onclick = () => { setSound(!soundOn()); $("#mute").textContent = soundOn() ? "Sound on" : "Sound off"; $("#mute").setAttribute("aria-pressed", !soundOn()); };
$("#full").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $("#app").requestFullscreen?.());
const code = (on) => { $("#app").classList.toggle("no-code", !on); $("#code-toggle").setAttribute("aria-pressed", on); };
$("#code-toggle").onclick = () => code($("#app").classList.contains("no-code"));
$("#screen").addEventListener("webglcontextlost", () => sorry("The graphics card gave up on that program. Reload the page to start again."));
$("#screen").addEventListener("webglcontextrestored", () => { $("#sorry").hidden = true; });

/* ---- go */
show("PILOT");
if (location.hash.length > 1) {
  const theirs = await readCut(location.hash, PROGRAMS.map((p) => p.name));
  for (const [name, source] of Object.entries(theirs)) {
    sources[name] = source;
    const wrong = await run(name, source);
    if (wrong) say(`${name}: ${wrong.message}`, true);
  }
  if (Object.keys(theirs).length) show(Object.keys(theirs)[0]);
}
addEventListener("hashchange", () => location.reload());
requestAnimationFrame(frame);
// For check.mjs.
/** For check.mjs: play `seconds` of the game at once, weaving and firing, without drawing. */
function advance(seconds, { fire = true, weave = true } = {}) {
  for (let t = 0; t < seconds && mode === "play"; t += 1 / 60) {
    const c = game.clock;
    game.step(1 / 60, { x: weave ? Math.sin(c * 1.3) : 0, y: weave ? Math.cos(c * 0.9) * 0.6 : 0, fire, boost: false, brake: false });
    react(game);
  }
}
window.starCob = { advance, toBoss: () => start({ from: { z: "boss", name: "ORIGIN" } }), get game() { return game; }, get demo() { return demo; }, get mode() { return mode; }, stage, start, show, get page() { return page; }, level, pause, say };
