# ChessTopia ♟🏝

**Play it:** https://lusob.github.io/chesstopia/ · English & Español (follows your browser language)

A turn-based strategy game on an isometric low-poly map where **chess is the engine of progress**.
Made for kids who already play decently (puzzle rating ~1000–1500):

- **Conquer villages by solving chess puzzles** picked at your level (Lichess puzzles, Glicko-2 rating).
- **Research techs that are chess themes**: fork, pin, back-rank mate, mate in 2… Each one unlocks
  a new kind of puzzle plus a short lesson.
- **Take rival capitals by beating their boss in a real game**: Stockfish with limited strength,
  5 tribes from ELO 800 to 1600. 5-minute skirmishes and 10-minute final battles.
- **Mistakes cost something**: hints count as a miss, leaving a puzzle counts as failing it, losing a
  battle kills one of your units, and you get one attempt per village per turn.

No accounts, no ads, no server: it is a static site (GitHub Pages) and works offline as a PWA.

## How to play
- **Villages**: tap a nearby one and solve its puzzle to capture it. Each city yields ★ every turn.
- **City upgrades**: a harder puzzle (once per city per turn). Higher levels give more ★.
- **Tech** (🧠): every tech is a puzzle theme with a lesson and practice.
- **Units**: recruited in your cities with ★. They explore the fog and give **helps in battle**
  (♞ hint in skirmishes, ♝ show threats, ♜ +1 min on the clock, ♛ threats + time). A big army
  also gives **undo**: 3 units around the city = 1 take-back, 5 = 2 (it even works after getting mated).
- **Rival tribes play too**: every few turns they take free villages or grow their cities, and each
  time their bosses get stronger (up to +150 ELO), so waiting has a cost. From turn 8 they may raid one
  of your cities: solve a defense puzzle or lose it (win it back in a skirmish). A unit inside or next
  to a city defends it on its own.
- **Buildings** (★, per city): lookout (see farther), port (coastal cities: units embark and sail as
  boats, up to 3 tiles, then land), walls (the city defends itself from raids) and market (+2 ★/turn).
- **The sea**: islets with advanced villages and ruins reachable only by boat, shipwrecks with a one-shot
  treasure puzzle (★ + 💎), a lighthouse in each corner (+1 💎 when you sail next to it) and trade
  routes (two of your ports joined by sea: +2 ★/turn each).
  Cities grow from a couple of houses to a packed town with towers and a monument.
- **Ruins and master towers**: one-shot surprise puzzles with rewards (★, 💎, map).
- **Battles**: put a unit next to a rival city and challenge the tribe. The tougher the boss, the
  bigger the victory celebration.
- **Settings** (⚙, chosen when starting a new game and changeable later): your chess ELO (the 5 bosses
  sit from −400 to +400 around it, and the first puzzles start accordingly), a relaxed ×2 battle clock,
  bosses that grow or not, rival raids on/off, and map size (small / normal / large).
- **Guide** (📖 on the cover and in settings): how every part of the game works, in Spanish and English.
- **Daily challenge** (🔥) with streaks, a **shop** (🎨, with 💎) with textured boards (wood, marble,
  volcano, galaxy…), piece sets (carved wood, ice, gold & obsidian, low-poly heroes…), capture animations (sent flying,
  shattered, explosion, stardust) and victory celebrations, **parents’ panel** with stats,
  and **endless mode** after the campaign.

## Development
```bash
npm install
npm run dev          # http://localhost:5173/chesstopia/   (?seed=123 for a given map)
npm test             # vitest: rating, economy, seeded maps, puzzle validity, i18n
npm run build && npm run preview
npm run e2e          # Playwright (with preview running): puzzle → capture → battle, iPad (es) and phone (en)
```

Stack: Vite + TypeScript, PixiJS (map), chess.js, Stockfish 17 WASM in a Web Worker, WebAudio
synthesized sounds (no audio files), vite-plugin-pwa.

### Puzzles
`public/puzzles/<theme>/<band>.json` is built from the [Lichess puzzle database](https://database.lichess.org/#puzzles) (CC0):
```bash
npm run puzzles                                   # downloads the first ~60 MB and filters
node scripts/build-puzzles.mjs --input lichess_db_puzzle.csv.zst --per-band 80
```
Compact format per puzzle: `[id, fen, "uci moves", rating]`. The first move is played by the opponent.

### Engine
`stockfish` (WASM *lite single-thread* build, no COOP/COEP headers needed) is copied from
`node_modules` to `public/engine/` before `dev`/`build`. GPLv3.

### Translations
`src/i18n/es.ts` and `src/i18n/en.ts` (a test checks both have the same keys and placeholders),
lessons in `src/ui/lessons/`. The language comes from `navigator.languages`; the ES/EN button on the
cover overrides it.

## Layout
```
src/
  app/         router, map controller (game.ts) and scenes (menu, puzzle, battle, tech, stats)
  chess/       touch board, puzzles, Glicko-2 rating, Stockfish UCI client
  world/       seeded map generation and rules (move, capture, fog, turns)
  progression/ tech tree, economy, rivals
  render/      PixiJS: iso projection, low-poly art, camera, effects
  ui/          HUD, dialogs, sounds (WebAudio), lessons, victory screen
  i18n/        texts (Spanish, English)
```

## Deploy
`.github/workflows/deploy.yml` runs the tests and build and publishes `dist/` to GitHub Pages on every
push to `main`.
