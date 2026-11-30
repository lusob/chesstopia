// Escena de puzzle: el rival juega, el niño busca la mejor jugada. Errores = reintento con pista.
import { setRich } from '../../assets/icons';
import { Board } from '../../chess/board';
import { pickPuzzle, PuzzleSession, uciToMove, type Puzzle } from '../../chess/puzzles';
import { updateRating } from '../../chess/rating';
import type { ThemeId } from '../../progression/techTree';
import { store } from '../../state/store';
import { t } from '../../i18n';
import { button, confirmDialog, h } from '../../ui/dialogs';
import { sfx } from '../../ui/sounds';
import { haptic, confetti } from '../../render/fx';
import { wait } from '../../render/tween';
import { pop, push } from '../router';
import { PLAYER_COLOR_CSS } from '../../progression/rivals';

export interface PuzzleResult {
  solved: boolean;
  clean: boolean;
  gaveUp: boolean;
  ratingBefore: number;
  ratingAfter: number;
  puzzle: Puzzle;
}

export interface PuzzleOpts {
  theme: ThemeId;
  target: number;
  title: string;
  subtitle?: string;
  /** Texto de recompensa a mostrar al resolver (lo calcula quien abre el puzzle). */
  reward?: (r: PuzzleResult) => string;
  onDone: (r: PuzzleResult) => void;
  /** Si es true no afecta al rating (lecciones). */
  practice?: boolean;
  /** Se llama cuando el puzzle empieza de verdad (el intento queda gastado). */
  onStart?: () => void;
}

declare global {
  interface Window {
    __ct?: Record<string, unknown>;
  }
}

export function openPuzzle(o: PuzzleOpts) {
  const status = h('div', { class: 'status' }, t('puzzle.loading'));
  const boardWrap = h('div', { class: 'board-wrap' });
  const info = h('div', { class: 'puzzle-info' });
  const actions = h('div', { class: 'actions' });
  const el = h(
    'div',
    { class: 'puzzle-scene' },
    h('div', { class: 'scene-head' }, button('✕', () => giveUp(true), 'btn icon ghost close-btn'), h('div', { class: 'titles' }, h('h2', {}, o.title), o.subtitle ? h('p', {}, o.subtitle) : null), info),
    h('div', { class: 'play-area' }, boardWrap, h('div', { class: 'side' }, status, actions)),
  );
  let session: PuzzleSession | null = null;
  let board: Board | null = null;
  let locked = true;
  let finished = false;
  let hintLevel = 0;
  let started = false;

  push({ el, destroy: () => board?.destroy() });

  const setStatus = (msg: string, cls = '') => {
    setRich(status, msg);
    status.className = `status ${cls}`;
  };

  // Partidas de verdad: una sola pista (señala la pieza, nunca la jugada) y 3 errores = fallado.
  // En las lecciones (práctica) las pistas son libres.
  const MAX_HINTS = 1;
  const MAX_MISTAKES = 3;
  const hintBtn = button(`💡 ${t('puzzle.hint')}${o.practice ? '' : ` · ${t('puzzle.hintCost')}`}`, () => hint(), 'btn hint-btn');
  const giveUpBtn = button(`🏳 ${t('puzzle.giveUp')}`, () => giveUp(false), 'btn ghost');

  const exclude = store.s.seen;
  pickPuzzle(o.theme, o.target, exclude)
    .then((p) => start(p))
    .catch(() => {
      setStatus(t('puzzle.loadError'), 'bad');
      actions.append(button(t('hud.back'), () => pop()));
    });

  async function start(p: Puzzle) {
    session = new PuzzleSession(p);
    window.__ct = { ...(window.__ct ?? {}), puzzle: session };
    const s = session;
    board = new Board(boardWrap, {
      getChess: () => s.chess,
      movable: () => (locked ? null : s.playerColor),
      onMove: (uci) => onMove(uci),
      onSound: (k) => sfx(k),
    });
    board.setTheme(store.s.boardTheme);
    board.setAccents({ [s.playerColor]: PLAYER_COLOR_CSS, [s.playerColor === 'w' ? 'b' : 'w']: '#e53e3e' });
    board.setOrientation(s.playerColor);
    board.setPosition(p.fen, null, false);
    info.textContent = t('puzzle.rating', { r: p.rating });
    setStatus(t('puzzle.yourMove', { color: t(s.playerColor === 'w' ? 'puzzle.white' : 'puzzle.black') }));
    actions.append(hintBtn, giveUpBtn);
    await wait(700);
    const m = s.start();
    board.setPosition(s.chess.fen(), [m.from, m.to]);
    locked = false;
    el.dataset.ready = '1';
    started = true;
    // Si se abandona (recarga o cierre de la app) contará como fallado
    if (!o.practice) store.update((st) => (st.pending = { kind: 'puzzle', rating: p.rating, theme: p.theme }));
    o.onStart?.();
    setStatus(t('puzzle.findBest'));
  }

  async function onMove(uci: string) {
    if (!session || !board || locked) return;
    const s = session;
    const res = s.tryMove(uci);
    if (res.kind === 'wrong') {
      // Enseñamos la jugada y la deshacemos
      locked = true;
      const before = s.chess.fen();
      try {
        s.chess.move(uciToMove(uci));
        board.setPosition(s.chess.fen(), [uci.slice(0, 2), uci.slice(2, 4)]);
        s.chess.undo();
      } catch {
        /* nada */
      }
      sfx('wrong');
      haptic([30, 40, 30]);
      const left = MAX_MISTAKES - s.mistakes;
      setStatus(o.practice ? t('puzzle.wrong') : left > 0 ? t('puzzle.wrongLeft', { n: left }) : t('puzzle.tooMany'), 'bad');
      await wait(450);
      board.setPosition(before, null);
      board.shake();
      if (!o.practice && s.mistakes >= MAX_MISTAKES) {
        locked = false;
        return giveUp(false);
      }
      if (!hintBtn.disabled) hintBtn.classList.add('pulse');
      locked = false;
      return;
    }
    const last = s.chess.history({ verbose: true }).at(-1)!;
    board.setPosition(s.chess.fen(), [last.from, last.to]);
    board.flash(last.to);
    if (res.kind === 'solved') return finish(true);
    sfx('good');
    setStatus(t('puzzle.good'), 'good');
    board.setHint([]);
    board.setArrows([]);
    hintLevel = 0;
    locked = true;
    await wait(500);
    const r = s.applyReply();
    board.setPosition(s.chess.fen(), [r.from, r.to]);
    locked = false;
    setStatus(t('puzzle.findBest'));
  }

  function hint() {
    if (!session || !board || locked) return;
    const exp = session.expected;
    if (!o.practice) {
      // Solo se señala la pieza que hay que mover; la jugada la tiene que encontrar el jugador
      if (session.hints >= MAX_HINTS || hintLevel > 0) return;
      session.hints++;
      hintLevel = 1;
      board.setHint([exp.slice(0, 2)]);
      hintBtn.disabled = true;
      hintBtn.classList.remove('pulse');
      setStatus(t('puzzle.hintUsed'));
      return;
    }
    session.hints++;
    hintLevel++;
    if (hintLevel === 1) board.setHint([exp.slice(0, 2)]);
    else board.setArrows([{ from: exp.slice(0, 2), to: exp.slice(2, 4) }]);
  }

  async function giveUp(close: boolean) {
    if (finished) return;
    if (!started || !session || !board) {
      // Aún no ha empezado: salir no cuenta
      if (close) {
        finished = true;
        pop();
      }
      return;
    }
    if (close) {
      if (o.practice) {
        finished = true;
        pop();
        return;
      }
      // Salir a medias cuenta como fallado (se enseña la solución)
      if (!(await confirmDialog(t('puzzle.exitConfirm')))) return;
    }
    while (locked && !finished) await wait(100);
    if (finished) return;
    locked = true;
    const s = session;
    while (!s.done) {
      const exp = s.expected;
      board.setArrows([{ from: exp.slice(0, 2), to: exp.slice(2, 4), color: '#e53e3e' }]);
      await wait(600);
      s.chess.move(uciToMove(exp));
      s.step++;
      board.setArrows([]);
      board.setPosition(s.chess.fen(), [exp.slice(0, 2), exp.slice(2, 4)]);
      await wait(500);
    }
    finish(false);
  }

  function finish(solved: boolean) {
    if (finished || !session) return;
    finished = true;
    locked = true;
    const s = session;
    const p = s.puzzle;
    const before = store.s.rating.r;
    const score = solved ? s.score() : 0;
    store.update((st) => {
      st.pending = null;
      if (!o.practice) {
        st.rating = updateRating(st.rating, p.rating, score);
        st.ratingHistory.push(st.rating.r);
        if (st.ratingHistory.length > 300) st.ratingHistory.shift();
      }
      const ts = (st.stats[p.theme] ??= { solved: 0, failed: 0, hinted: 0 });
      if (solved) ts.solved++;
      else ts.failed++;
      if (s.hints > 0) ts.hinted++;
      st.seen.push(p.id);
      if (st.seen.length > 3000) st.seen.splice(0, 500);
    });
    const result: PuzzleResult = {
      solved,
      clean: solved && s.mistakes === 0 && s.hints === 0,
      gaveUp: !solved,
      ratingBefore: before,
      ratingAfter: store.s.rating.r,
      puzzle: p,
    };
    actions.innerHTML = '';
    if (solved) {
      sfx('solved');
      haptic(40);
      const r = board!.el.getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height / 2);
      setStatus(`🎉 ${t('puzzle.solved')}`, 'good');
    } else {
      sfx('lose');
      setStatus(t('puzzle.failed'), 'bad');
    }
    const delta = result.ratingAfter - result.ratingBefore;
    actions.append(
      h(
        'div',
        { class: 'result' },
        o.reward && solved ? h('div', { class: 'reward' }, o.reward(result)) : null,
        o.practice ? null : h('div', { class: `delta ${delta >= 0 ? 'up' : 'down'}` }, `${t('puzzle.ratingChange', { from: result.ratingBefore, to: result.ratingAfter })} (${delta >= 0 ? '+' : ''}${delta})`),
        s.mistakes ? h('div', { class: 'muted' }, t('puzzle.mistakes', { n: s.mistakes })) : null,
      ),
      button(t('puzzle.continue'), () => {
        pop();
        o.onDone(result);
      }, 'btn primary big continue-btn'),
    );
    el.dataset.finished = solved ? 'solved' : 'failed';
  }
}
