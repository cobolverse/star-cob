// node test/glsl.mjs: cobgl compiles every picture program, Khronos's glslangValidator (if
// it is installed) has to agree that the GLSL is good, and every program, the rules too,
// has to compile in GnuCOBOL (if cobc is installed). Lines stay inside columns 8 to 72.
import { readFile, writeFile, mkdtemp } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compile } from "../vendor/cobgl/cobgl.js";
import { PROGRAMS, passes } from "../site/programs.js";

const root = new URL("..", import.meta.url).pathname, cob = join(root, "cob");
const books = { CAMERA: await readFile(join(cob, "CAMERA.cpy"), "utf8") };
const has = (tool, arg) => { try { execFileSync(tool, [arg], { stdio: "ignore" }); return true; } catch { return false; } };
const validator = has("glslangValidator", "--version"), cobc = has("cobc", "--version");
const dir = await mkdtemp(join(tmpdir(), "glsl-"));
const sources = Object.fromEntries(await Promise.all(PROGRAMS.map(async ({ name }) => [name, await readFile(join(cob, `${name}.cbl`), "utf8")])));
let bad = 0;
const fail = (what, e) => { bad++; console.log(`${what}: FAILED ${e.file ?? ""}${e.line ? ` line ${e.line}` : ""} ${e.message}${e.stdout ? `\n${e.stdout}` : ""}`); };

for (const [name, text] of Object.entries(sources)) {
  text.split("\n").forEach((l, i) => { if (l.length > 72) fail(name, { line: i + 1, message: `is ${l.length} columns wide` }); });
}
for (const pass of passes(sources)) {
  try {
    const opts = { books, memory: true, dials: true };
    const vertex = pass.vertex ? compile(pass.vertex, { ...opts, file: pass.vertexFile }) : null;
    const pixel = compile(pass.pixel, { ...opts, file: pass.file, ...(vertex ? { from: vertex } : {}) });
    for (const [made, ext] of [[vertex, "vert"], [pixel, "frag"]]) {
      if (!made) continue;
      const file = join(dir, `${pass.name}.${ext}`);
      await writeFile(file, made.code);
      if (validator) execFileSync("glslangValidator", [file], { stdio: "pipe" });
    }
    console.log(`${pass.name}: GLSL ok`);
  } catch (e) { fail(pass.name, e); }
}
for (const { name } of PROGRAMS.filter((p) => p.js)) {
  try { compile(sources[name], { target: "js", file: name }); console.log(`${name}: JavaScript ok`); } catch (e) { fail(name, e); }
}
if (cobc) for (const name of Object.keys(sources)) {
  try { execFileSync("cobc", ["-fsyntax-only", "-I", cob, join(cob, `${name}.cbl`)], { stdio: "pipe" }); } catch (e) { fail(`${name} in GnuCOBOL`, { message: String(e.stderr) }); }
}
if (cobc) console.log("GnuCOBOL: every program compiles");
process.exit(bad ? 1 : 0);
