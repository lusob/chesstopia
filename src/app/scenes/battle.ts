// Partidas contra una tribu (Stockfish con ELO limitado):
// - escaramuza (pueblo rival): 5+3, el jefe algo más flojo, como mucho 1 pista;
// - batalla final (capital): 10+5, a fuerza completa y sin pistas.
import { setRich } from '../../assets/icons';
import { Chess, type Square } from 'chess.js';
import { Board } from '../../chess/board';
import { getEngine } from '../../chess/engine.worker';
import { uciToMove } from '../../chess/puzzles';
import { engineSettings, pickMove, PLAYER_COLOR_CSS, TRIBES, type Tribe } from '../../progression/rivals';
import { BATTLE_RULES, battleReward, celebrationTier, type BattleKind, type Helps, type UnitType } from '../../progression/economy';
import { store } from '../../state/store';
import { CLOCK_FACTOR } from '../../state/settings';
import { helpsText, t } from '../../i18n';
import { button, confirmDialog, h, modal, toast } from '../../ui/dialogs';
import { sfx } from '../../ui/sounds';
import { celebrate } from '../../ui/celebrate';
import { wait } from '../../render/tween';
import { pop, push } from '../router';

export type BattleOutcome = 'win' | 'lose' | 'draw' | 'abort';

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

export function openBattle(tribeId: number, kind: BattleKind, helpsIn: Helps, stake: UnitType, onStart: () => void, onDone: (o: BattleOutcome) => void, eloBonus = 0) {
  const tribe: Tribe = TRIBES[tribeId];
  const rules = BATTLE_RULES[kind];
  // ELO del rival: el de la tribu, el ajuste por tipo de batalla y lo que ha crecido la tribu
  const eloOffset = rules.eloOffset + eloBonus;
  const final = kind === 'final';
  const chess = new Chess();
  // Capitales: alterna colores; escaramuzas: al azar
  const playerColor: 'w' | 'b' = final ? (store.s.battlesWon.length % 2 === 0 ? 'w' : 'b') : Math.random() < 0.5 ? 'w' : 'b';
  const bossColor = playerColor === 'w' ? 'b' : 'w';
  const helps = { ...helpsIn };
  let thinking = false;
  let over = false;
  // Reloj relajado (ajustes): el doble de minutos
  const minutes = rules.minutes * CLOCK_FACTOR[store.s.settings?.clock ?? 'normal'];
  const base = minutes * 60_000;
  const clocks = { w: base, b: base };
  clocks[playerColor] += helps.time * 60_000;
  const incMs = rules.incSec * 1000;
  let tickStart = performance.now();
  let timer: ReturnType<typeof setInterval> | null = null;

  const title = t(final ? 'battle.vs' : 'battle.vsSkirmish', { tribe: t(tribe.key) });
  const sub = t('battle.boss', { icon: '', elo: tribe.elo + eloOffset, style: t(`style.${tribe.style}`) });
  const status = h('div', { class: 'status' }, t('battle.loadingEngine'));
  const clockMe = h('div', { class: 'clock me' });
  const clockBoss = h('div', { class: 'clock boss' });
  const boardWrap = h('div', { class: 'board-wrap' });
  const helpRow = h('div', { class: 'actions helps' });
  const el = h(
    'div',
    { class: `battle-scene ${kind}`, style: `--tribe:${tribe.colorCss}` },
    h(
      'div',
      { class: 'scene-head' },
      h('div', { class: 'boss-avatar' }, tribe.bossIcon),
      h('div', { class: 'titles' }, h('h2', {}, title), h('p', {}, `${sub} · ⏱ ${minutes}+${rules.incSec}`)),
    ),
    h('div', { class: 'play-area' }, h('div', { class: 'board-col' }, clockBoss, boardWrap, clockMe), h('div', { class: 'side' }, status, helpRow)),
  );

  const board = new Board(boardWrap, {
    getChess: () => chess,
    movable: () => (thinking || over ? null : playerColor),
    onMove: (uci) => playerMove(uci),
    onSound: (k) => sfx(k),
  });
  board.setTheme(tribe.board);
  board.setAccents({ [playerColor]: PLAYER_COLOR_CSS, [bossColor]: tribe.colorCss });
  board.setOrientation(playerColor);
  board.setPosition(chess.fen(), null, false);

  push({
    el,
    destroy: () => {
      if (timer) clearInterval(timer);
      board.destroy();
    },
  });
  window.__ct = { ...(window.__ct ?? {}), battle: { chess, playerColor, kind } };

  const fmt = (ms: number) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const renderClocks = () => {
    const now = performance.now();
    const turn = chess.turn();
    const live = { ...clocks };
    if (!over && timer) live[turn] -= now - tickStart;
    setRich(clockMe, `🙂 ${t('tribe.player')} · ${fmt(live[playerColor])}`);
    setRich(clockBoss, `${tribe.bossIcon} ${t(tribe.key)} · ${fmt(live[bossColor])}`);
    clockMe.classList.toggle('active', turn === playerColor && !over);
    clockBoss.classList.toggle('active', turn !== playerColor && !over);
    clockMe.classList.toggle('low', live[playerColor] < 30_000);
    if (!over && live[turn] <= 0) {
      clocks[turn] = 0;
      end(turn === playerColor ? 'lose' : 'win', t('battle.timeout'));
    }
  };
  const switchClock = () => {
    const now = performance.now();
    const moved = chess.turn() === 'w' ? 'b' : 'w'; // ya se ha hecho la jugada
    clocks[moved] -= now - tickStart;
    clocks[moved] += incMs;
    tickStart = now;
  };

  const renderHelps = () => {
    helpRow.innerHTML = '';
    if (rules.maxHints > 0) helpRow.append(button(`💡 ${t('battle.hint', { n: helps.hint })}`, () => useHint(), 'btn', helps.hint <= 0));
    if (helps.undo > 0 || helpsIn.undo > 0) helpRow.append(button(`↩ ${t('battle.undo', { n: helps.undo })}`, () => void (!over && undo()), 'btn undo-btn', !canUndo()));
    helpRow.append(
      button(`👁 ${t('battle.threats', { n: helps.threats })}`, () => useThreats(), 'btn', helps.threats <= 0),
      button(`🏳 ${t('battle.resign')}`, async () => {
        if (await confirmDialog(t('battle.resignConfirm'))) end('lose');
      }, 'btn ghost'),
    );
  };

  // Intro
  const intro = h(
    'div',
    { class: 'battle-intro' },
    h('div', { class: 'boss-big' }, tribe.bossIcon),
    h('h2', {}, title),
    h('p', {}, sub),
    h('p', {}, t(final ? 'battle.intro' : 'battle.introSkirmish', { min: minutes })),
    h('p', { class: 'muted' }, helpsText(helps)),
    helps.undo ? null : h('p', { class: 'muted small' }, t('battle.undoHint')),
    helps.time ? h('p', { class: 'muted' }, t('battle.timeBonus', { n: helps.time })) : null,
    h('p', { class: 'muted' }, t('battle.color', { color: t(playerColor === 'w' ? 'puzzle.white' : 'puzzle.black') })),
    h('p', { class: 'stakes' }, `⚠️ ${t('battle.stakes', { unit: t(`unit.${stake}`) })}`),
  );
  let closeIntro = () => {};
  intro.append(button(t('battle.start'), () => (closeIntro(), begin()), 'btn primary big start-battle'));
  closeIntro = modal(intro, { dismissable: false });

  async function begin() {
    onStart(); // el ataque del turno queda gastado; abandonar = derrota
    renderHelps();
    tickStart = performance.now();
    timer = setInterval(renderClocks, 250);
    el.dataset.ready = '1';
    if (chess.turn() !== playerColor) await engineMove();
    else status.textContent = t('battle.yourTurn');
  }

  async function playerMove(uci: string) {
    if (over || thinking) return;
    try {
      const m = chess.move(uciToMove(uci));
      switchClock();
      board.setPosition(chess.fen(), [m.from, m.to]);
      board.setThreats([]);
      board.setArrows([]);
    } catch {
      return;
    }
    if (checkEnd()) return;
    await engineMove();
  }

  async function engineMove() {
    thinking = true;
    status.textContent = t('battle.thinking');
    renderHelps();
    const set = engineSettings(tribe, eloOffset);
    const fen = chess.fen();
    let uci = '';
    try {
      const [cands] = await Promise.all([getEngine().search(fen, { movetimeMs: set.movetimeMs, multiPv: set.multiPv, elo: set.elo }), wait(300)]);
      uci = pickMove(
        cands,
        tribe,
        Math.random,
        () => {
          const ms = chess.moves({ verbose: true });
          const m = ms[Math.floor(Math.random() * ms.length)];
          return m.from + m.to + (m.promotion ?? '');
        },
        eloOffset,
      );
    } catch {
      toast(t('battle.engineError'));
    }
    if (over) return;
    if (!uci) {
      const ms = chess.moves({ verbose: true });
      uci = ms[0].from + ms[0].to + (ms[0].promotion ?? '');
    }
    const m = chess.move(uciToMove(uci));
    switchClock();
    board.setPosition(chess.fen(), [m.from, m.to]);
    thinking = false;
    if (checkEnd()) return;
    setRich(status, chess.inCheck() ? `⚠️ ${t('battle.check')} ${t('battle.yourTurn')}` : t('battle.yourTurn'));
    renderHelps();
  }

  /** Se puede deshacer en tu turno si ya has jugado algo (tu jugada + la respuesta del jefe). */
  function canUndo() {
    if (helps.undo <= 0 || thinking || chess.turn() !== playerColor) return false;
    const hist = chess.history();
    return hist.length >= 2;
  }

  /** Quita la respuesta del jefe y tu última jugada. El reloj sigue como estaba. */
  function undo() {
    if (!canUndo()) return false;
    helps.undo--;
    chess.undo();
    chess.undo();
    const last = chess.history({ verbose: true }).at(-1);
    board.setPosition(chess.fen(), last ? [last.from, last.to] : null);
    board.setThreats([]);
    board.setArrows([]);
    sfx('move');
    setRich(status, t('battle.undone'));
    renderHelps();
    return true;
  }

  function checkEnd(): boolean {
    if (!chess.isGameOver()) return false;
    if (chess.isCheckmate()) end(chess.turn() === playerColor ? 'lose' : 'win');
    else end('draw');
    return true;
  }

  async function useHint() {
    if (over || thinking || helps.hint <= 0 || chess.turn() !== playerColor) return;
    helps.hint--;
    renderHelps();
    status.textContent = '…';
    try {
      const [best] = await getEngine().search(chess.fen(), { movetimeMs: 900 });
      if (best) board.setArrows([{ from: best.uci.slice(0, 2), to: best.uci.slice(2, 4) }]);
    } catch {
      toast(t('battle.engineError'));
    }
    status.textContent = t('battle.yourTurn');
  }

  function useThreats() {
    if (over || helps.threats <= 0) return;
    helps.threats--;
    const threatened: string[] = [];
    for (const row of chess.board())
      for (const p of row) {
        if (!p || p.color !== playerColor) continue;
        const att = chess.attackers(p.square as Square, bossColor);
        if (!att.length) continue;
        const def = chess.attackers(p.square as Square, playerColor).length;
        const minAtt = Math.min(...att.map((sq) => VALUE[chess.get(sq)!.type]));
        if (!def || minAtt < VALUE[p.type]) threatened.push(p.square);
      }
    board.setThreats(threatened);
    setRich(status, threatened.length ? t('battle.threatsOn') : t('battle.threatsNone'));
    renderHelps();
  }

  async function end(o: BattleOutcome, reason?: string) {
    if (over) return;
    over = true;
    if (timer) clearInterval(timer);
    renderClocks();
    await wait(600);
    if (o === 'win') {
      // Celebración por niveles: más espectáculo cuanto más fuerte es el rival
      const elo = tribe.elo + eloOffset;
      const reward = battleReward(kind, elo);
      el.dataset.finished = o;
      await celebrate({
        tier: celebrationTier(kind, elo),
        title: t('victory.title'),
        subtitle: t(final ? 'victory.final' : 'victory.skirmish', { tribe: t(tribe.key) }),
        bossIcon: tribe.bossIcon,
        tribeColor: tribe.colorCss,
        elo,
        stars: reward.stars,
        gems: reward.gems,
      });
      pop();
      onDone(o);
      return;
    }
    const msg = o === 'lose' ? t('battle.lost') : t('battle.draw');
    sfx('lose');
    const box = h('div', { class: 'battle-end' }, h('div', { class: 'boss-big' }, o === 'draw' ? '🤝' : tribe.bossIcon), reason ? h('p', { class: 'muted' }, reason) : null, h('h2', {}, msg));
    let close = () => {};
    // Mate (o tablas) en la partida: si te queda un deshacer, puedes volver atrás y seguir
    if (!reason && chess.isGameOver() && canUndo())
      box.append(
        button(`↩ ${t('battle.undo', { n: helps.undo })}`, () => {
          close();
          over = false;
          delete el.dataset.finished;
          undo();
          tickStart = performance.now();
          timer = setInterval(renderClocks, 250);
        }, 'btn big undo-end-btn'),
      );
    box.append(button(t('puzzle.continue'), () => (close(), pop(), onDone(o)), 'btn primary big continue-btn'));
    close = modal(box, { dismissable: false });
    el.dataset.finished = o;
  }
}
