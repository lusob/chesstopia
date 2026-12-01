// Guía de juego (es/en). Cada sección: icono, título y párrafos; **negrita** y «- » para listas.
export interface GuideSection {
  id: string;
  icon: string;
  title: string;
  body: string[];
}

const es: GuideSection[] = [
  {
    id: 'goal',
    icon: '👑',
    title: 'El objetivo',
    body: [
      'Diriges una tribu en una isla. Haz crecer tu imperio resolviendo puzzles de ajedrez y **vence a los 5 jefes rivales** en partidas de verdad para conquistar sus capitales.',
      'Cada jefe es más fuerte que el anterior. Su nivel se coloca alrededor del tuyo: cámbialo en **⚙ Ajustes**.',
    ],
  },
  {
    id: 'turns',
    icon: '⏭',
    title: 'El mapa y los turnos',
    body: [
      '- Toca una unidad y luego uno de los **puntos blancos** para moverla. Cada unidad se mueve una vez por turno.',
      '- Toca una casilla, pueblo o ciudad para ver qué puedes hacer allí.',
      '- Pulsa **⏭ Terminar turno** para cobrar las ★ de tus ciudades. Las tribus rivales juegan entonces su turno.',
      '- Si pierdes el mapa de vista, aparece **🎯 Centrar**.',
    ],
  },
  {
    id: 'villages',
    icon: '🛖',
    title: 'Pueblos y puzzles',
    body: [
      'Un pueblo libre se conquista **resolviendo un puzzle** de su tema. Tiene que estar a 2 casillas de una ciudad tuya o tener una unidad al lado, y necesitas la tecnología de su tema.',
      '- Solo **1 pista**, que marca la pieza que hay que mover.',
      '- Con **3 errores** el puzzle cuenta como fallado y te enseña la solución.',
      '- Un intento por pueblo y turno. Si fallas, vuelve a probar el turno siguiente.',
      'Los puzzles vienen de Lichess y se adaptan a tu nivel: tu **rating** (arriba a la derecha) sube al acertar y baja al fallar.',
    ],
  },
  {
    id: 'cities',
    icon: '🏘',
    title: 'Ciudades y edificios',
    body: [
      'Cada ciudad da ★ cada turno. **Súbela de nivel** con un puzzle más difícil (una vez por ciudad y turno): cuanto más nivel, más ★ y más grande se ve.',
      '- 🔭 **Torre vigía** (3 ★): ves más lejos.',
      '- ⚓ **Puerto** (5 ★, solo en la costa): tus unidades embarcan.',
      '- 🧱 **Murallas** (6 ★): la ciudad se defiende sola de los ataques.',
      '- 🏪 **Mercado** (8 ★): +2 ★ por turno.',
    ],
  },
  {
    id: 'units',
    icon: '♞',
    title: 'Unidades',
    body: [
      'Se reclutan con ★ en tus ciudades. Puedes tener 2 más que ciudades. Exploran la niebla, defienden tus ciudades y te dan **ayudas en las batallas**:',
      '- ♟ **Peón** (2 ★): explora.',
      '- ♞ **Caballo** (4 ★): se mueve lejos; 💡 1 pista en escaramuzas.',
      '- ♝ **Alfil** (5 ★): 👁 marca tus piezas amenazadas.',
      '- ♜ **Torre** (6 ★): ⏱ +1 minuto de reloj.',
      '- ♛ **Dama** (10 ★): amenazas y +1 minuto.',
      'Un ejército grande da **↩ deshacer**: 3 unidades alrededor de la ciudad = 1, 5 o más = 2.',
    ],
  },
  {
    id: 'tech',
    icon: '🧠',
    title: 'Tecnologías',
    body: [
      'Cada tecnología es un **tema de ajedrez** (horquilla, clavada, mate de pasillo, mate en 2…). Cuesta ★ y trae una lección corta con práctica.',
      'Al investigarla, puedes conquistar los pueblos de ese tema. Las de más nivel cuestan más y su coste sube con el tamaño de tu imperio.',
    ],
  },
  {
    id: 'battles',
    icon: '⚔',
    title: 'Batallas contra los jefes',
    body: [
      'Pon una o más unidades **al lado de una ciudad rival** y desafía a su tribu. Juegas una partida de verdad contra Stockfish con fuerza limitada.',
      '- **Escaramuza** (pueblo rival, 5+3): el jefe juega algo más flojo y puede haber 1 pista.',
      '- **Batalla final** (capital, 10+5): a toda su fuerza y sin pistas. Ganarla vence a la tribu.',
      '- Un ataque por ciudad y turno. Si pierdes, **pierdes tu unidad más valiosa** de las que atacan.',
      '- **↩ Deshacer** quita tu última jugada y la respuesta del jefe. Funciona incluso después de recibir mate (no si se acaba el tiempo o te rindes).',
      'Con el **reloj relajado** (⚙ Ajustes) las partidas duran el doble.',
    ],
  },
  {
    id: 'rivals',
    icon: '🛡',
    title: 'Las tribus rivales',
    body: [
      'Ellas también juegan: se quedan pueblos libres y hacen crecer sus ciudades. Cada vez que crecen, **su jefe se hace más fuerte** (hasta +150 ELO), así que esperar tiene un precio.',
      'Desde el turno 8 pueden **atacar una ciudad tuya**: resuelve el puzzle de defensa o la pierdes (puedes recuperarla con una escaramuza). Una unidad dentro o al lado, o unas murallas, la defienden sin puzzle.',
      'Ambas cosas se pueden desactivar en **⚙ Ajustes**.',
    ],
  },
  {
    id: 'sea',
    icon: '⚓',
    title: 'El mar',
    body: [
      'Con un **puerto**, una unidad en la ciudad puede navegar como barco hasta 3 casillas por turno y desembarcar en la costa.',
      '- **Islotes**: pueblos de temas avanzados y ruinas a los que solo se llega en barco.',
      '- **Barcos hundidos**: puzzle sorpresa de un solo intento. Premio: 3–6 ★ y 1 💎.',
      '- **Faros** en las esquinas: navega a su lado para encenderlos (+1 💎).',
      '- **Rutas comerciales**: dos puertos tuyos unidos por mar dan +2 ★ por turno cada uno.',
    ],
  },
  {
    id: 'sites',
    icon: '🏛',
    title: 'Ruinas y torres maestras',
    body: [
      'Puzzles sorpresa de **un solo intento**. Las ruinas dan ★, una 💎 o descubren el mapa; las torres maestras son más difíciles y dan 2 💎 y una gran vista.',
    ],
  },
  {
    id: 'gems',
    icon: '💎',
    title: 'Gemas y tienda',
    body: [
      'Las 💎 se ganan venciendo jefes fuertes, en ruinas, torres, pecios, faros y con el reto diario.',
      'Gástalas en la **🎨 tienda**: tableros con textura, juegos de piezas, animaciones de captura y celebraciones de victoria.',
    ],
  },
  {
    id: 'extra',
    icon: '🔥',
    title: 'Reto diario, modo infinito y estadísticas',
    body: [
      '- **🔥 Reto diario**: un puzzle al día (+5 ★ y 1 💎). Encadena días para hacer racha.',
      '- **♾ Modo infinito**: puzzles sin fin cuando terminas la campaña.',
      '- **📊 Estadísticas**: aciertos por tema, evolución del rating y logros (útil para los padres).',
    ],
  },
  {
    id: 'tips',
    icon: '💡',
    title: 'Consejos',
    body: [
      '- Conquista pronto los pueblos cercanos: más ciudades = más ★.',
      '- Investiga los temas que más te cuesten: la lección y la práctica ayudan mucho.',
      '- Antes de una batalla final, lleva **3 o 5 unidades** para tener deshacer, amenazas y tiempo extra.',
      '- Deja una unidad junto a tus ciudades de la frontera, o construye murallas.',
      '- Si un jefe te resulta muy difícil (o muy fácil), ajusta tu nivel en **⚙ Ajustes**.',
    ],
  },
];

const en: GuideSection[] = [
  {
    id: 'goal',
    icon: '👑',
    title: 'The goal',
    body: [
      'You lead a tribe on an island. Grow your empire by solving chess puzzles and **beat the 5 rival bosses** in real games to conquer their capitals.',
      'Each boss is stronger than the last. Their level is set around yours: change it in **⚙ Settings**.',
    ],
  },
  {
    id: 'turns',
    icon: '⏭',
    title: 'The map and turns',
    body: [
      '- Tap a unit, then one of the **white dots** to move it. Each unit moves once per turn.',
      '- Tap a tile, village or city to see what you can do there.',
      '- Press **⏭ End turn** to collect ★ from your cities. Then the rival tribes play their turn.',
      '- If the map drifts out of view, **🎯 Recenter** appears.',
    ],
  },
  {
    id: 'villages',
    icon: '🛖',
    title: 'Villages and puzzles',
    body: [
      'A free village is captured by **solving a puzzle** of its theme. It must be within 2 tiles of one of your cities or have a unit next to it, and you need the tech for its theme.',
      '- Just **1 hint**, which marks the piece to move.',
      '- After **3 mistakes** the puzzle counts as failed and shows you the solution.',
      '- One attempt per village per turn. If you fail, try again next turn.',
      'Puzzles come from Lichess and adapt to you: your **rating** (top right) goes up when you solve and down when you miss.',
    ],
  },
  {
    id: 'cities',
    icon: '🏘',
    title: 'Cities and buildings',
    body: [
      'Every city yields ★ each turn. **Level it up** with a harder puzzle (once per city per turn): higher levels give more ★ and look bigger.',
      '- 🔭 **Lookout** (3 ★): see farther.',
      '- ⚓ **Port** (5 ★, coast only): your units can embark.',
      '- 🧱 **Walls** (6 ★): the city defends itself from raids.',
      '- 🏪 **Market** (8 ★): +2 ★ per turn.',
    ],
  },
  {
    id: 'units',
    icon: '♞',
    title: 'Units',
    body: [
      'Recruited with ★ in your cities. You can have 2 more than your number of cities. They explore the fog, guard your cities and give you **helps in battle**:',
      '- ♟ **Pawn** (2 ★): explores.',
      '- ♞ **Knight** (4 ★): moves far; 💡 1 hint in skirmishes.',
      '- ♝ **Bishop** (5 ★): 👁 marks your threatened pieces.',
      '- ♜ **Rook** (6 ★): ⏱ +1 minute on the clock.',
      '- ♛ **Queen** (10 ★): threats and +1 minute.',
      'A big army gives **↩ undo**: 3 units around the city = 1, 5 or more = 2.',
    ],
  },
  {
    id: 'tech',
    icon: '🧠',
    title: 'Techs',
    body: [
      'Every tech is a **chess theme** (fork, pin, back-rank mate, mate in 2…). It costs ★ and comes with a short lesson and practice.',
      'Once researched, you can capture villages of that theme. Higher techs cost more, and the cost grows with your empire.',
    ],
  },
  {
    id: 'battles',
    icon: '⚔',
    title: 'Battles against the bosses',
    body: [
      'Put one or more units **next to a rival city** and challenge its tribe. You play a real game against Stockfish at limited strength.',
      '- **Skirmish** (rival village, 5+3): the boss plays a bit weaker and there may be 1 hint.',
      '- **Final battle** (capital, 10+5): full strength, no hints. Winning it defeats the tribe.',
      '- One attack per city per turn. If you lose, **you lose your most valuable attacking unit**.',
      '- **↩ Undo** takes back your last move and the boss reply. It even works after getting mated (not on time-out or resigning).',
      'With the **relaxed clock** (⚙ Settings) games last twice as long.',
    ],
  },
  {
    id: 'rivals',
    icon: '🛡',
    title: 'The rival tribes',
    body: [
      'They play too: they take free villages and grow their cities. Every time they grow, **their boss gets stronger** (up to +150 ELO), so waiting has a cost.',
      'From turn 8 they may **raid one of your cities**: solve the defense puzzle or lose it (win it back in a skirmish). A unit inside or next to it, or walls, defend it with no puzzle.',
      'Both can be turned off in **⚙ Settings**.',
    ],
  },
  {
    id: 'sea',
    icon: '⚓',
    title: 'The sea',
    body: [
      'With a **port**, a unit in the city can sail as a boat up to 3 tiles per turn and land on the coast.',
      '- **Islets**: advanced-theme villages and ruins reachable only by boat.',
      '- **Shipwrecks**: a one-shot surprise puzzle. Prize: 3–6 ★ and 1 💎.',
      '- **Lighthouses** in the corners: sail next to one to light it (+1 💎).',
      '- **Trade routes**: two of your ports joined by sea give +2 ★ per turn each.',
    ],
  },
  {
    id: 'sites',
    icon: '🏛',
    title: 'Ruins and master towers',
    body: ['**One-shot** surprise puzzles. Ruins give ★, a 💎 or reveal the map; master towers are harder and give 2 💎 and a wide view.'],
  },
  {
    id: 'gems',
    icon: '💎',
    title: 'Gems and the shop',
    body: [
      '💎 come from beating strong bosses, ruins, towers, shipwrecks, lighthouses and the daily challenge.',
      'Spend them in the **🎨 shop**: textured boards, piece sets, capture animations and victory celebrations.',
    ],
  },
  {
    id: 'extra',
    icon: '🔥',
    title: 'Daily challenge, endless mode and stats',
    body: [
      '- **🔥 Daily challenge**: one puzzle a day (+5 ★ and 1 💎). Play on consecutive days to build a streak.',
      '- **♾ Endless mode**: never-ending puzzles once the campaign is won.',
      '- **📊 Stats**: accuracy by theme, rating history and achievements (handy for parents).',
    ],
  },
  {
    id: 'tips',
    icon: '💡',
    title: 'Tips',
    body: [
      '- Capture nearby villages early: more cities = more ★.',
      '- Research the themes you find hardest: the lesson and practice help a lot.',
      '- Before a final battle, bring **3 or 5 units** for undo, threats and extra time.',
      '- Keep a unit next to your border cities, or build walls.',
      '- If a boss feels too hard (or too easy), adjust your level in **⚙ Settings**.',
    ],
  },
];

export const GUIDE: Record<'es' | 'en', GuideSection[]> = { es, en };
