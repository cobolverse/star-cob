# Star Cob

A 90s rail shooter whose level is the git history of [cobolverse](https://github.com/cobolverse), drawn and run by COBOL.

**Play it: [cobolverse.github.io/star-cob](https://cobolverse.github.io/star-cob/)**

![COB-1 over the punched-card ground, a day's banner, and the commit in its sights](site/card.jpg)

You fly COB-1 through the organization's newest commits, oldest first. Every enemy is a commit, shaped by what kind of
change it is. Shoot one and it is merged into your history, on the left, and powers you up. The red ones broke CI: they
power you down until you click them to revert them. Commits that get past you wait on a side branch; click one to
cherry-pick it. Each day of commits has its own sky and opens with a gate: fly through for a full shield, and if you go
down, you go on from the last gate you passed, history and all. The organization's public events are on the way too: stars to
pick up, releases to fly through, issues that are mines, new repositories that stand by the side.

At the end, ORIGIN guards main with a shield of 99999. Every shot that hits it takes off one.

Or open `BOSS`.

There is no game engine. [cobgl](https://github.com/cobolverse/cobgl) compiles eight COBOL programs as the page loads,
six for the graphics card and two for the rules, and again whenever you change one. The code is next to the picture: edit
it while you fly, and time slows down to a third while you type.

| Program | |
|---|---|
| [`PILOT`](cob/PILOT.cbl) | your ship: speed, shield, hull, guns, and what each kind of merged commit is worth |
| [`BOSS`](cob/BOSS.cbl) | ORIGIN's shield, hull and volleys |
| [`HULLS`](cob/HULLS.cbl), [`FACE`](cob/FACE.cbl) | every ship: a vertex program that places, turns and lights each face, and the pixels of a face |
| [`SKY`](cob/SKY.cbl) | the sky, the hills and the ground, which is one long punched card |
| [`SPARKS`](cob/SPARKS.cbl), [`SPARK`](cob/SPARK.cbl) | explosions |
| [`SCREEN`](cob/SCREEN.cbl) | prints the frame like a console of 1993, dithered with scan lines, and puts the instruments on top |

## Things to try

- In `PILOT`, set `HULL` to 9999. Set `GUNS` to 5. Make a broken commit cost nothing with `BROKEN-COST`.
- In `BOSS`, give `BOSS-SHIELD` a smaller `VALUE`. Or change `TAKE-DAMAGE` so a hit takes off its whole power.
- In `SCREEN`, set `SHADES` to 4 or `DITHER` to 0. In `SKY`, turn `TILE` and `HILLS`.
- "Copy a link to my COBOL" puts your versions in the link.

## How the level is made

[`tools/snapshot.mjs`](tools/snapshot.mjs) reads the newest commits on the default branch of every public repository in the
organization, whether CI passed for each, and the organization's public events. The site's build runs it every morning, so
the level is always the latest history. [`data/level.json`](data/level.json) is the snapshot the site falls back on.
[`site/level.js`](site/level.js) turns it into the level: a run of commits to one repository is a wave, a day is a sky.

The ships are a few points each; [`site/models.js`](site/models.js) gives every part its convex hull, so every face is flat.
There is no depth buffer: as on a console of the day, things are drawn far to near.

## Work on it

```sh
python3 site/build.py --out _site && python3 -m http.server -d _site   # play it
node test/glsl.mjs                                                     # GLSL validates (glslangValidator), GnuCOBOL compiles
node test/play.mjs                                                     # plays the game without a screen
npm install --no-save playwright-core@1 && node site/check.mjs _site   # plays it in Chrome
GITHUB_TOKEN=... node tools/snapshot.mjs data/level.json               # a new snapshot
```

`vendor/cobgl` is an unchanged copy of cobgl's `src/` at the commit in [`COMMIT`](vendor/cobgl/COMMIT). Fix it there.

The music and sounds are made on the spot by Web Audio oscillators; there are no recordings. Everything here, the ships,
the music and the name, is original.
