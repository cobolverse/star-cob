# AGENTS.md

A rail shooter in COBOL. `README.md` says what each program does.

| Path | What |
|---|---|
| `cob/` | the COBOL: two programs of rules for the CPU (`PILOT`, `BOSS`), six for the graphics card, and the copybook `CAMERA` |
| `site/` | the page: `app.js` wires it up, `game.js` moves things, `render.js` makes the tables the GPU programs read, `level.js` builds the level, `history.js` draws the git graph |
| `tools/snapshot.mjs` | reads cobolverse's history from GitHub into `data/level.json` |
| `vendor/cobgl/` | cobgl's `src/`, unchanged, at `COMMIT` |
| `test/`, `site/check.mjs` | the checks CI runs (commands in the README) |

Rules:

- A rule that is a number belongs in `PILOT` or `BOSS`. A picture that can be computed in COBOL is computed in COBOL. JavaScript moves things and asks.
- A number worth playing with goes in WORKING-STORAGE with a `VALUE` and an 88 `THRU` range: that makes it a slider.
- Every program compiles in GnuCOBOL as well. Fixed format, columns 8 to 72.
- No depth buffer: `render.js` sorts far to near, and each part of a shape is convex.
- Everything is original: no names, ships, music or looks from another game.
- Don't edit `vendor/`; fix cobgl and copy it again.
