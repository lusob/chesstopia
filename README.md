# ChessTopia ♟🏝

Juego de estrategia por turnos en un mapa isométrico low-poly cuyo motor de progreso es el ajedrez.
Pensado para niños de nivel intermedio (ELO 1000–1500): **conquistas pueblos resolviendo puzzles**,
**compras tecnologías que son temas de ajedrez** (horquilla, clavada, mate en 2…) y **conquistas las
capitales rivales ganando partidas completas** a jefes con ELO creciente (Stockfish con fuerza limitada).

Todo es estático (GitHub Pages) y funciona offline como PWA.

## Cómo se juega
- **Pueblos**: toca uno cercano y resuelve su puzzle para capturarlo. Cada ciudad da ★ por turno.
- **Mejorar ciudades**: un puzzle más difícil (uno por ciudad y turno). Niveles altos dan más ★ y edificios.
- **Tecnologías** (🧠): cada una desbloquea un tema de puzzles y una lección corta con práctica.
- **Unidades**: se reclutan en tus ciudades con ★, exploran la niebla y dan **ayudas en batalla**
  (♞ pista, ♝ ver amenazas, ♜ deshacer, ♛ todo).
- **Ruinas y torres del maestro**: puzzles sorpresa con premios (★, 💎, mapa).
- **Batallas**: rodea una capital rival con una unidad y desafía al jefe (5 tribus, ELO 800 → 1600).
- **Desafío diario** (🔥) con racha, **tienda de tableros** (🎨, con 💎), **panel de padres** y
  **modo infinito** al terminar la campaña.

## Desarrollo
```bash
npm install
npm run dev          # http://localhost:5173/chesstopia/   (?seed=123 para un mapa concreto)
npm test             # vitest: rating, economía, mapa por semilla, validez de los puzzles
npm run build && npm run preview
npm run e2e          # Playwright (con preview arrancado): puzzle → captura → batalla, iPad y móvil
```

### Puzzles
`public/puzzles/<tema>/<rango>.json` se genera con la base de datos de puzzles de
[Lichess](https://database.lichess.org/#puzzles) (CC0):
```bash
npm run puzzles                                   # descarga los primeros ~60 MB y filtra
node scripts/build-puzzles.mjs --input lichess_db_puzzle.csv.zst --per-band 80
```
Formato compacto por puzzle: `[id, fen, "jugadas uci", rating]`. La primera jugada la hace el rival.

### Motor
`stockfish` (build WASM *lite single-thread*, no necesita cabeceras COOP/COEP) se copia de
`node_modules` a `public/engine/` antes de `dev`/`build`. Licencia GPLv3.

## Estructura
```
src/
  app/        router, controlador del mapa (game.ts) y escenas (menú, puzzle, batalla, tecnologías, stats)
  chess/      tablero táctil, puzzles, rating Glicko-2, cliente UCI de Stockfish
  world/      generación del mapa por semilla y reglas (mover, capturar, niebla, turnos)
  progression/ árbol tecnológico, economía, rivales
  render/     PixiJS: proyección iso, arte low-poly, cámara, efectos
  ui/         HUD, diálogos, sonidos (WebAudio), lecciones
  i18n/       textos (español)
```

## Despliegue
`.github/workflows/deploy.yml` ejecuta tests y build y publica `dist/` en GitHub Pages en cada push a
`main` (activa *Settings → Pages → Source: GitHub Actions*).
