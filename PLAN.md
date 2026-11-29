# Plan: ChessTopia

## Contexto
Un juego de estrategia estilo *The Battle of Polytopia* (mapa isométrico low-poly, tribus, ciudades, estrellas ★, árbol tecnológico) cuyo motor de progreso es el ajedrez. Público: un niño de nivel intermedio (ELO 1000–1500). Objetivo: **gamificar conceptos de ajedrez** (clavadas, horquillas, mates en 2, finales…) que de otra forma resultan áridos.
- Los **recursos se ganan resolviendo puzzles** cada vez más difíciles.
- Las **batallas finales** son partidas rápidas completas contra rivales (motor con ELO limitado).
- **Serverless**: estático en GitHub Pages, sin backend. Repo nuevo `chesstopia`, Vite + GitHub Actions, tablet/móvil primero (PWA offline).
- El prototipo previo `/home/user/chessopia/index.html` (piezas como unidades en un mapa) se reaprovecha solo como referencia de reglas del mapa; el proyecto empieza limpio.

## Bucle de juego (game design)
1. **Mapa del mundo (estilo Polytopia)**: isla isométrica con niebla. Tu tribu tiene una capital y descubre pueblos, ruinas y "torres de maestro".
2. **Puzzles = economía**:
   - Cada **pueblo** se conquista resolviendo un puzzle de su tema (p. ej. "Pueblo de la Horquilla"). Al capturarlo, da ★ por turno.
   - **Subir de nivel una ciudad** = puzzle más difícil del mismo tema. Las ciudades de nivel alto dan más ★ y desbloquean edificios.
   - **Ruinas** = puzzle sorpresa con premio (★ extra, gemas, cosmética).
   - **Desafío diario**: un puzzle con racha (streak).
3. **Árbol tecnológico = currículo de ajedrez**. Se compran tecnologías con ★; cada una desbloquea un tema de puzzles y una lección corta interactiva: Mate en 1 → Horquilla → Clavada → Ataque descubierto → Desviación → Mate en 2 → Finales de peones → Sacrificio → Mate en 3… Los temas avanzados exigen los previos, igual que el árbol de Polytopia.
4. **Ejército y batallas finales**:
   - Con ★ se reclutan unidades visibles en el mapa (piezas animadas).
   - Para conquistar la **capital de una tribu rival** hay que ganar una **partida rápida completa** contra su "jefe". Cada tribu es un rival con ELO creciente (≈800 → 1600) y estilo propio (agresivo, posicional…).
   - Ventaja estratégica: las unidades/tecnologías compradas dan **ayudas en la batalla** (p. ej. "1 pista", "deshacer jugada", "ver amenazas") en lugar de alterar las reglas del ajedrez.
5. **Victoria de la campaña**: conquistar todas las capitales. Después llega el "modo infinito" con puzzles por ELO.

### Dificultad adaptativa
- Rating de puzzles propio del jugador (Glicko-2 simplificado, guardado en local), con inicio ≈1000.
- El puzzle servido está dentro de ±150 del rating y filtrado por tema. Para que un pueblo "cueste más", se suma un desplazamiento según su nivel.
- Fallar no castiga fuerte: se puede reintentar con pista (menos ★) para mantener la motivación de un niño.

## Datos y motores (todo en cliente)
- **Puzzles**: base de datos de Lichess (licencia CC0). Un script de preparación (`scripts/build-puzzles.mjs`, se ejecuta en local o en la Action) filtra rating 600–1900, popularidad alta y temas relevantes, y genera trozos JSON por tema y franja de ELO (`public/puzzles/<tema>/<rango>.json`, unos pocos MB en total). Se cargan bajo demanda y quedan en caché para usar offline.
- **Reglas**: `chess.js` (validación, FEN/SAN).
- **Rivales**: `stockfish` (build WASM lite, single-thread para no requerir cabeceras COOP/COEP en Pages) en un Web Worker, con `UCI_LimitStrength` + `UCI_Elo` y un tiempo por jugada corto. Para ELO < 1320 (mínimo de Stockfish), se mezclan jugadas aleatorias razonables con las del motor.
- **Tablero**: componente propio sobre canvas/DOM (táctil: arrastrar o tocar-tocar), con flechas, resaltado de casillas y animaciones de piezas.

## Visual estilo Polytopia
- **Motor de render**: PixiJS v8 para el mapa isométrico (tiles en rombo, vista 2:1), cámara con pan/zoom táctil y animaciones con tweens (GSAP o un tweener propio).
- **Arte**: sprites SVG low-poly con colores planos y sombras simples, creados en el repo (`src/assets/`): terreno (llanura, bosque, montaña, agua animada), pueblos por nivel, tribus con paleta propia y piezas de ajedrez como "unidades" con bandera.
- **Detalles de pulido**: nubes de niebla que se disipan, rebote al seleccionar, pop de ★ volando al contador, fuegos artificiales al subir de nivel, transición mapa → puzzle (zoom al pueblo), sonidos cortos (Howler.js) y háptica en móvil.
- **UI**: barra superior (★, turno, rating), botones grandes, tipografía redondeada, todo en español y con i18n preparado.

## Arquitectura (Vite + TypeScript)
```
chesstopia/
  index.html, vite.config.ts (base: '/chesstopia/'), vite-plugin-pwa
  .github/workflows/deploy.yml     # build + deploy a GitHub Pages
  scripts/build-puzzles.mjs        # Lichess CSV → JSON por tema/rango
  public/puzzles/…  public/sounds/…
  src/
    main.ts, app/router.ts         # escenas: Menú, Mapa, Puzzle, Batalla, Tecnologías, Lección
    state/store.ts, save.ts        # estado global + persistencia localStorage/IndexedDB
    world/mapgen.ts, world.ts      # generación por semilla, tribus, pueblos, niebla
    render/iso.ts, mapScene.ts, sprites.ts, fx.ts
    chess/board.ts                 # tablero táctil animado
    chess/puzzles.ts, rating.ts    # selector de puzzles y Glicko
    chess/engine.worker.ts         # Stockfish UCI
    progression/techTree.ts, economy.ts, rivals.ts
    ui/hud.ts, dialogs.ts, lessons/*.ts
  tests/ (vitest): rating, economía, mapgen, validación de puzzles
```

## Fases
1. **Esqueleto y despliegue**: repo `chesstopia`, Vite+TS, Action a Pages, PWA y la pantalla de puzzle con `chess.js` + tablero táctil + 200 puzzles de muestra. *Se juega online desde el día 1.*
2. **Mapa Polytopia**: render isométrico, cámara, niebla, pueblos y la capital. Tocar un pueblo lleva a su puzzle; al resolverlo se captura y da ★ por turno.
3. **Progresión**: árbol tecnológico = temas, lecciones cortas, rating adaptativo, niveles de ciudad y guardado.
4. **Batallas finales**: Stockfish worker, 4–6 tribus rivales con ELO y estilo, ayudas compradas, conquista de capitales y fin de campaña.
5. **Pulido visual y sonoro**: arte SVG definitivo, animaciones, partículas, sonidos, tutorial guiado y logros/rachas.
6. **Extra (opcional)**: panel para padres (estadísticas por tema), exportar progreso y modo infinito.

## Verificación
- `npm run test` (vitest): rating, economía, generación de mapa reproducible por semilla y que todo puzzle del JSON tenga solución legal según `chess.js`.
- `npm run build && npm run preview`, más un script Playwright (Chromium preinstalado) que juega un puzzle, captura un pueblo y arranca una batalla. Capturas en viewport de tablet (iPad) y móvil.
- La Action publica en `https://<usuario>.github.io/chesstopia/`. Se comprueba la carga en el móvil y el modo offline (PWA).
