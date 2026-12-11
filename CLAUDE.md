# Dodge game — handoff notes for the next Claude session

A browser bullet-hell "rhythm dodge" game (plain HTML5 canvas + vanilla JS, no build step, no dependencies).
You move a small character left/right and jump; bullets and attacks are timed to each song's music.
The owner plays it mostly through a published Claude artifact (see "Publishing") and asks for new songs,
new attacks, more lavish presentation, skins, and fixes.

- **README.md** (English): feature list, every song described in detail, file table.
- **MANUAL.md** (Japanese, written for a beginner): how everything works, section by section. Keep it updated with every change.
  Section 5-xx is one section per song's new attacks (latest: 5-24 SANCTUS, then 5-25 "軽くするための道具").
- Code comments and in-game text are **Japanese**, in plain words (the manual's reader is a beginner). Match that.

## Running

Open `index.html` directly, or serve the folder (`python3 -m http.server`). Over `file://` the song fetch is blocked by CORS
and the game falls back to streaming the mp3 (expected console errors, harmless).

## Map of the code

- `index.html` — script order matters: song data (`songs/*-env.js`, `*-score.js`) → `game.js` → `progress.js` → `economy.js`
  → `songs/<song>.js` (each calls `addSong`) → `visuals.js` → `visuals-<theme>.js` (each sets `THEMES.<name>`) → `visuals-exr.js` last.
- `game.js` — engine: physics, `spawn()`, patterns (`ring`, `fan`, `laser`, `floorStrike`, `curtain`, `geyser`, `stream`, `lockOn`,
  `roller`, `timeStop`, `lowrider`, …), `stageTo()` (tilt/spin/mirror/zoom/follow/wind…), chart runner, difficulty, audio
  (`loadSongFile` keeps each played mp3 in memory for the session).
- `visuals.js` — drawing core, camera (`th.camera(T,bp,k)` hook), bullets, lasers (`th.laser` hook), hero + skins (`paintHero`,
  `paintSig` / `paintSigGacha` for skin "signature" effects).
- `progress.js` — achievements (`ACH_GROUPS`), skins (`SKINS`), collection UI with animated previews. Now **112 achievements, 113 skins**
  (18 gacha-only). `economy.js` — coins, daily challenges, gacha.
- `style.css` — per-song page colours via `body[data-theme="<theme>"]` (bright themes need dark text: see `day`, `chain`, `sanctus`).
- `songs/<id>-compose.py` — numpy/scipy synthesis of every original song (writes a wav + `score.json` of beat numbers).

Physics/geometry worth knowing: canvas 800×750, `GROUND_Y` ≈ 694, player 20×20 with hitbox inset `HIT_INSET = 6`,
run 260 px/s, jump airtime ≈ 0.69 s and apex ≈ 131 px; three platforms at (120,600,w150), (530,600,w150), (320,500,w160).
Difficulty changes only lives/invulnerability, never the chart.

## Songs (id · title · theme)

abyss · Abyss · abyss — revive · And Revive The Melody · revive — baile · NEON BAILE · baile — candy · Candy Pop Parade · candy —
chain · CHAIN REACTION · chain — circlepit · Circle Pit · punk — echoes · Echoes · cave — emperror · the EmpErroR · emperror (+ emperror-classic) —
extremeex · ExtremeEX (3-min medley, + extremeex-classic) · exr — firststep · First Step (beginner, not counted in achievements) · day —
malware · Malware · virus — moratorium · モラトリウム · dusk — ongeki / ongeki-shin · 怨撃 · ongeki — overture · Grand Overture · hall —
prism · Prism · prism — sanctus · SANCTUS · sanctus — segment · segment · glass — shiki · Shiki · shiki — tectonic · TECTONIC · quake —
unknown · Re:Unknown X (+ unknown-classic) · touhou — vertigo · Vertigo · gyro — ward13 · Ward 13 · horror.

The newest work, most likely to be asked about:
- **SANCTUS** (`songs/sanctus*.js`, `visuals-sanctus.js`): 120 BPM strict fugue "in the heavens" on synthesised violin, harp and a
  concert grand piano (+ soft choir, bells, timpani). Attacks are unique to it: piano keys pop up from a keyboard floor, a violin bow
  saws across the floor, plucked harp strings whip the floor, angel wings blow wind (`stage.wind`) with drifting feathers, Dies-irae notes
  scroll along a staff (C/D on the floor = jump), the scales of judgment drop a weight on your half, jagged lightning, a grand pause that
  freezes everything. Open note: the solo piano entry at bar 12 is a little quieter than before the piano rework (offered to raise it).
- **CHAIN REACTION** (`songs/chain*.js`, `visuals-chain.js`): 144 BPM electro-pop, bullets step on the beat (`stepper` / `crSnap`),
  the room ticks, sways and spins (`stage.spin`), I Wanna-style cherries, dominoes, marbles.
- **NEON BAILE**: Brazilian phonk with a distorted 808 and double-speed hard kick.

## What the owner has asked for (keep doing this)

- New songs are **original compositions** synthesised in `songs/<id>-compose.py` (no ffmpeg; mp3 via `lameenc`). Instrumental — the
  choir sings vowels only; no lyrics unless asked.
- Each song gets **its own attacks** that fit its instruments and theme. The owner explicitly said re-using the same rings/fans/lasers as
  older songs is boring: invent mechanics tied to the music (e.g. a melody that becomes the floor, a bow, a staff of notes).
- Presentation should be **lavish**: a full theme file with pre-rendered backgrounds, section changes, instrument-linked visuals,
  readable telegraphs. On bright backgrounds give bullets dark outlines and beams a dark backing line.
- Each song adds **3 achievements** (clear = lv2, HARD clear = lv3, S rank = lv4) and **3 skins** (`need:` those ids), usually with a new
  `sig` effect in `paintSig`. Update the counts in MANUAL.md (section 4.5) when you add some.
- Respect the "画面演出" setting: camera effects go through `th.camera` (scaled by `fxScale`); skip big spins when `fxScale` is small.

## Adding a song — the pipeline that has been used

1. Write `songs/<id>-compose.py` (copy the structure of `sanctus-compose.py` / `chain-compose.py`: `Bus`, instruments, a `score` dict of
   beat numbers per event, mix, master, write `<id>.wav` + `score.json`). Beat 0 is at t = 0.5 s in every song.
   Install deps with **`python3 -m pip install numpy scipy lameenc librosa`** (plain `pip` here installs for another Python).
   Run it from a scratch directory: `python3 /path/to/repo/songs/<id>-compose.py`.
2. `python3 tools/song_assets.py --wav <id>.wav --score score.json --id <id> --const <CONST> --title "<Title>" --mp3 <File>.mp3`
   → `<File>.mp3`, `songs/<id>-env.js` (`ENV_<CONST>`), `songs/<id>-score.js` (`SCORE_<CONST>`). Then hand-edit the score header lines.
3. `songs/<id>.js`: beat helpers, `SECTIONS` (sky colours, banner names), `speedAt`, the chart function (`burst`/`fire` cues), `addSong({...})`.
4. `visuals-<theme>.js`: `THEMES.<theme> = { background, floor, platform, bullet, laser, kinds: {...}, camera, world, banner, hint, title,
   reset, update, release }` — see `visuals-sanctus.js` / `visuals-chain.js` for complete examples (`release` must free canvases with `freeArt`).
5. `index.html` (3 script tags), `style.css` (`body[data-theme]`), `progress.js` (3 achievements + 3 skins), `visuals.js` (new `sig`),
   MANUAL.md (file map, counts, a new 5-xx section, theme list) and README.md (song paragraph + file table).
6. Test (below), commit, push, publish.

## Testing (tools/, headless Chromium via Playwright)

Playwright is installed globally in these containers; `tools/pw.cjs` finds it and `/opt/pw-browsers/chromium`. Never run `playwright install`.
- `node tools/bot.cjs <id> [t0] [t1] [seed] [difficulty]` — lookahead bot. **Release bar: 0 hits** on normal, hard, impossible and easy
  (different seeds). A hit tagged `noSafe` means an unavoidable spot: fix the chart there.
- `node tools/idle.cjs <id>` — density gauge (a player who never moves, at 5 spots). Averages: chain 69, baile 79, sanctus 71–80,
  tectonic 129 ("hard"). It cannot see attacks that force running.
- `node tools/shots.cjs <id> <outDir> <t1> <t2> …` — screenshots at song times (game paused after drawing so the frame matches).
- `node tools/perf.cjs <id>` — drawScene cost; judge by **p95** (recent songs 1–4 ms). Every song shows 100–600 ms spikes every ~48 frames
  in headless Chromium; that is the test setup, not the game.
- Headless Chromium has no AAC codec: `the EmpErroR.mp3` is really an MP4/AAC file and fails to play there (fine in real browsers).

## Publishing (the owner plays the artifact)

- Artifact: https://claude.ai/artifact/LSHNQQ81z5n6MKcJLzMwcd (private, owned by the user). Publish with the Artifact tool and `url` set
  to it; send changed repo files in `files` (e.g. `{"songs/x.js": "/home/user/dodge-game/songs/x.js", "X.mp3": ".../X.mp3"}`). Files you
  leave out stay as they are. `.py` files are not servable; don't send them.
- The page itself is the body of `index.html`. **The published page has one extra artifact-only `<script>` tag right after `game.js`
  whose file lives only in the artifact. It is intentionally not in this repository — never add it here, and keep it when you republish.**
  Before republishing the page, `Artifact read` the live page and build the new page from it (merge the repo's `index.html` changes in).
- A publish that touches a file this session has not read is refused: read it with `Artifact read` (`path`), check it matches the
  previous commit, then publish again.

## Git

Work has been on branch `ccr-850eca46-pzr6nb` (a new session gets its own designated branch). Commit messages: a short imperative subject
naming the song/feature, a body explaining what and why, and the attribution trailers your session is given. Don't open a PR unless asked.
