// node site/check.mjs _site: plays Star Cob in Chrome as a visitor would. Fails on a script
// error, a failed request, a shader that doesn't build, sideways scrolling or a failed step.
// SHOTS=dir keeps a picture of each step.
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, extname, normalize } from "node:path";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url), dir = process.argv[2] || "_site", { SHOTS } = process.env;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".cbl": "text/plain", ".cpy": "text/plain" };
let chromium, options = {};
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("playwright-core")); options = { channel: "chrome" }; }

const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://x").pathname, file = path.endsWith("/") ? `${path}index.html` : path;
  try { res.writeHead(200, { "content-type": TYPES[extname(file)] || "text/plain; charset=utf-8" }).end(await readFile(join(dir, normalize(file)))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ ...options, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
if (SHOTS) await mkdir(SHOTS, { recursive: true });
// PRINT_SHOTS=1 also prints each picture into the log, as base64, for a reader who can't fetch artifacts.
const print = async (path) => { if (!process.env.PRINT_SHOTS) return; const b = (await readFile(path)).toString("base64"); for (let i = 0; i < b.length; i += 60000) console.log(`SHOT ${path} ${i} ${b.slice(i, i + 60000)}`); };
const shot = async (page, name) => { if (SHOTS) { const path = join(SHOTS, `${name}.jpg`); await page.locator("#bezel").screenshot({ path, type: "jpeg", quality: 82 }); await print(path); } };
const shotPage = async (page, name) => { if (SHOTS) { const path = join(SHOTS, `${name}.jpg`); await page.screenshot({ path, type: "jpeg", quality: 75 }); await print(path); } };
const fps = (page) => page.evaluate(() => new Promise((done) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else done(n / 2); }; requestAnimationFrame(f); }));

async function visit(name, viewport, steps) {
  const context = await browser.newContext({ viewport, permissions: ["clipboard-read", "clipboard-write"] }), page = await context.newPage(), problems = [];
  page.on("pageerror", (e) => problems.push(`script error: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  try {
    await page.goto(url);
    await page.waitForFunction(() => window.starCob?.demo?.clock > 1, null, { timeout: 90000 });
    assert.equal(await page.locator("#sorry").isVisible(), false, await page.locator("#sorry").textContent());
    await steps(page);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) problems.push(`the page scrolls sideways by ${over}px`);
  } catch (e) { problems.push(e.stack ?? e.message); }
  console.log(`${name}: ${problems.length ? "FAILED" : "ok"}`);
  for (const p of problems) console.log(`  ${p}`);
  await context.close();
  return problems.length;
}

/** How many different colours the picture has: a dead shader has one. */
const colours = (page) => page.evaluate(() => {
  const p = starCob.stage.read(), seen = new Set();
  for (let i = 0; i < p.length; i += 4 * 37) seen.add([0, 1, 2].map((c) => Math.round(p[i + c] * 15)).join());
  return seen.size;
});
const until = (page, f, arg, timeout = 120000) => page.waitForFunction(f, arg, { timeout, polling: 200 });
const hold = async (page, keys, ms) => { for (const k of keys) await page.keyboard.down(k); await page.waitForTimeout(ms); for (const k of keys) await page.keyboard.up(k); };

const big = { width: 1440, height: 900 };
const results = [];
results.push(await visit("fly, merge, revert, cherry-pick, and edit ORIGIN's shield to 0", big, async (page) => {
  assert.ok(await colours(page) > 12, "the demo behind the title draws a picture");
  await shotPage(page, "0-title");
  await page.locator("#start").click();
  assert.equal(await page.locator("#title").isVisible(), false);
  console.log(`  ${await fps(page)} frames a second in this browser`);
  // The keys work.
  const x0 = await page.evaluate(() => starCob.game.ship.x);
  await hold(page, [" ", "ArrowRight"], 1500);
  assert.ok(await page.evaluate((x) => starCob.game.ship.x > x, x0), "the arrow keys steer");
  assert.ok(await page.evaluate(() => starCob.game.bolts.length > 0 || starCob.game.clock > 0), "space fires");
  // Then fly a while at once, weaving and firing, and look.
  await page.evaluate(() => starCob.advance(24));
  await page.waitForTimeout(600);
  await shot(page, "1-flying");
  await shotPage(page, "2-flying-page");
  const h = await page.evaluate(() => ({ rows: starCob.game.history.rows.length, merged: starCob.game.history.merged, state: starCob.game.state }));
  assert.ok(h.rows > 0, `the history has rows (${JSON.stringify(h)})`);
  assert.equal(await page.locator("#graph li").count(), h.rows);
  // Cherry-pick something that got away, if anything did.
  const side = page.locator("#graph li.side button.can").first();
  if (await side.count()) {
    const before = await page.evaluate(() => starCob.game.history.picks);
    await side.click();
    assert.equal(await page.evaluate(() => starCob.game.history.picks), before + 1, "a click cherry-picks");
  }
  const red = page.locator("#graph li.fail button.can").first();
  if (await red.count()) {
    const before = await page.evaluate(() => starCob.game.counts.broken);
    await red.click();
    assert.equal(await page.evaluate(() => starCob.game.counts.broken), before - 1, "a click reverts");
  }
  // Edit PILOT: a new HULL is what you have now.
  await page.locator('#tabs [data-name="PILOT"]').click();
  await page.evaluate(() => { const p = starCob.page, t = p.text.replace(/(01 HULL +PIC 9\(4\) VALUE )\d+\./, "$19999."); p.set(t, { keep: true }); document.querySelector("#src textarea").dispatchEvent(new Event("input")); });
  await until(page, () => starCob.game.ship.hull > 9000, null, 10000);
  await page.locator("#screen").click();
  // Straight to ORIGIN, with the history kept.
  await page.evaluate(() => starCob.toBoss());
  await page.evaluate(() => starCob.advance(9, { weave: false }));
  await until(page, () => starCob.game.boss?.arrived, null, 60000);
  await page.evaluate(() => starCob.advance(2, { weave: false }));
  await page.waitForTimeout(500);
  await shot(page, "3-origin");
  const shield = await page.evaluate(() => starCob.game.boss.shield);
  assert.ok(shield > 99000, `ORIGIN's shield holds (${shield})`);
  // The fast way: BOSS-SHIELD to 0.
  await page.locator('#tabs [data-name="BOSS"]').click();
  const area = page.locator("#src textarea");
  await area.click();
  const source = await area.inputValue(), at = source.indexOf("VALUE 99999.") + 6;
  await area.evaluate((el, at) => { el.setSelectionRange(at, at + 5); }, at);
  await page.keyboard.type("0");
  await until(page, () => starCob.game.boss.shield === 0, null, 20000);
  await page.locator("#screen").click();
  await shot(page, "4-shield-down");
  await page.evaluate(() => starCob.advance(0.6, { weave: false }));
  await page.waitForTimeout(400);
  await shot(page, "4b-hull");
  // Half its hull gone, ORIGIN fires spirals.
  await page.evaluate(() => { while (starCob.game.boss.phase < 3 && starCob.game.state === "boss") starCob.advance(0.5, { weave: false }); });
  await page.waitForTimeout(500);
  await shot(page, "4c-spirals");
  await page.evaluate(() => starCob.advance(60, { weave: false }));
  await until(page, () => ["winning", "won"].includes(starCob.game.state), null, 30000);
  await until(page, () => starCob.mode === "over", null, 20000);
  await shotPage(page, "5-won");
  assert.equal(await page.locator("#end-title").textContent(), "MAIN IS GREEN");
}));
results.push(await visit("go down, and go on from the last gate", big, async (page) => {
  await page.locator("#start").click();
  await page.evaluate(() => { while (!starCob.game.checkpoint && starCob.game.state === "play") starCob.advance(1); });
  const gate = await page.evaluate(() => starCob.game.checkpoint);
  assert.ok(gate, "a day's gate is a checkpoint");
  const rows = await page.evaluate(() => starCob.game.history.rows.length);
  await page.evaluate(() => { starCob.game.ship.hull = 0; });
  await until(page, () => starCob.mode === "over", null, 30000);
  assert.equal(await page.evaluate(() => starCob.game.history.rows.length), rows, "nothing is added to the history once you are down");
  assert.equal(await page.locator("#end-title").textContent(), "HULL BREACH");
  await shotPage(page, "7-lost");
  await page.locator("#retry-boss").click();
  assert.equal(await page.evaluate(() => starCob.game.state), "play");
  assert.equal(await page.evaluate(() => starCob.game.history.rows.length), rows, "the history comes along");
  await page.locator("#pause").click();
  assert.ok(await page.locator("#paused").isVisible(), "the game pauses");
  await shot(page, "8-paused");
}));
results.push(await visit("a phone", { width: 390, height: 844 }, async (page) => {
  await shotPage(page, "6-phone");
}));
await browser.close();
server.close();
process.exit(results.some(Boolean) ? 1 : 0);
