// Tablero táctil animado (DOM): arrastrar o tocar-tocar, flechas, resaltados y animaciones de piezas.
import type { Chess, Square } from 'chess.js';
import { pieceDataUrl, type PieceType } from '../assets/pieces';

/** Tableros-terreno estilo isla (prado, desierto, nieve…): cada tribu juega en el suyo. */
export const BOARD_THEMES: Record<string, { light: string; dark: string; edge: string; edge2: string; cost: number }> = {
  meadow: { light: '#b8e47e', dark: '#6fb444', edge: '#9a6a3c', edge2: '#6e4a28', cost: 0 },
  desert: { light: '#f7e1a8', dark: '#e2b468', edge: '#c08a4a', edge2: '#8f6233', cost: 2 },
  ocean: { light: '#bfeef5', dark: '#5fbcdc', edge: '#3b86b3', edge2: '#265c80', cost: 3 },
  snow: { light: '#f5fafd', dark: '#a9cbe0', edge: '#7b9bb5', edge2: '#566f85', cost: 3 },
  stone: { light: '#d8d2e4', dark: '#9d93b5', edge: '#6b6282', edge2: '#4a4360', cost: 4 },
  jungle: { light: '#8fdcaa', dark: '#3e9e6a', edge: '#7a5230', edge2: '#533720', cost: 5 },
};
export const DEFAULT_BOARD = 'meadow';

export interface BoardOpts {
  getChess: () => Chess;
  /** Color que puede mover ahora (null = bloqueado). */
  movable: () => 'w' | 'b' | null;
  onMove: (uci: string) => void;
  onSound?: (kind: 'move' | 'capture') => void;
}

const FILES = 'abcdefgh';
interface PieceEl {
  el: HTMLImageElement;
  key: string; // color+tipo
  sq: string;
}

export class Board {
  readonly el: HTMLDivElement;
  private squaresEl: HTMLDivElement;
  private piecesEl: HTMLDivElement;
  private svg: SVGSVGElement;
  private pieces: PieceEl[] = [];
  private orientation: 'w' | 'b' = 'w';
  private selected: string | null = null;
  private dests: string[] = [];
  private lastMove: [string, string] | null = null;
  private hintSquares: string[] = [];
  private threatSquares: string[] = [];
  private drag: { pe: PieceEl; startX: number; startY: number; moved: boolean } | null = null;
  private promo: HTMLDivElement | null = null;

  constructor(
    parent: HTMLElement,
    private opts: BoardOpts,
  ) {
    this.el = document.createElement('div');
    this.el.className = 'board';
    this.squaresEl = document.createElement('div');
    this.squaresEl.className = 'board-squares';
    this.piecesEl = document.createElement('div');
    this.piecesEl.className = 'board-pieces';
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('viewBox', '0 0 800 800');
    this.svg.classList.add('board-arrows');
    this.el.append(this.squaresEl, this.piecesEl, this.svg);
    for (let i = 0; i < 64; i++) {
      const d = document.createElement('div');
      d.className = 'sq';
      this.squaresEl.append(d);
    }
    parent.append(this.el);
    this.layoutSquares();
    this.el.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMoveEv);
    window.addEventListener('pointerup', this.onUp);
  }

  destroy() {
    window.removeEventListener('pointermove', this.onMoveEv);
    window.removeEventListener('pointerup', this.onUp);
    this.el.remove();
  }

  setTheme(name: string) {
    const t = BOARD_THEMES[name] ?? BOARD_THEMES[DEFAULT_BOARD];
    this.el.style.setProperty('--light', t.light);
    this.el.style.setProperty('--dark', t.dark);
    this.el.style.setProperty('--edge', t.edge);
    this.el.style.setProperty('--edge2', t.edge2);
  }

  private accents: { w?: string; b?: string } = {};
  /** Color de tribu en la base de las piezas de cada bando. */
  setAccents(a: { w?: string; b?: string }) {
    this.accents = a;
    for (const p of this.pieces) p.el.src = pieceDataUrl(p.key[1] as PieceType, p.key[0] as 'w' | 'b', a[p.key[0] as 'w' | 'b']);
  }

  setOrientation(c: 'w' | 'b') {
    this.orientation = c;
    this.layoutSquares();
    for (const p of this.pieces) this.place(p.el, p.sq, false);
    this.redrawArrows();
  }

  private sqName(i: number): string {
    const file = i % 8;
    const rank = Math.floor(i / 8);
    return this.orientation === 'w' ? FILES[file] + (8 - rank) : FILES[7 - file] + (rank + 1);
  }
  private sqXY(sq: string): [number, number] {
    const f = FILES.indexOf(sq[0]);
    const r = Number(sq[1]) - 1;
    return this.orientation === 'w' ? [f, 7 - r] : [7 - f, r];
  }

  private layoutSquares() {
    [...this.squaresEl.children].forEach((d, i) => {
      const name = this.sqName(i);
      const f = FILES.indexOf(name[0]);
      const r = Number(name[1]);
      const el = d as HTMLDivElement;
      el.dataset.square = name;
      el.className = `sq ${(f + r) % 2 === 0 ? 'light' : 'dark'}`;
      el.innerHTML = '';
      const col = i % 8;
      const row = Math.floor(i / 8);
      if (col === 0) el.insertAdjacentHTML('beforeend', `<span class="coord rank">${name[1]}</span>`);
      if (row === 7) el.insertAdjacentHTML('beforeend', `<span class="coord file">${name[0]}</span>`);
    });
    this.refreshMarks();
  }

  private place(el: HTMLElement, sq: string, animate: boolean) {
    const [x, y] = this.sqXY(sq);
    el.style.transition = animate ? 'transform 220ms cubic-bezier(.3,.7,.4,1)' : 'none';
    el.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
  }

  /** Sincroniza con un FEN animando lo que se mueve (incluye enroque, al paso y coronación). */
  setPosition(fen: string, lastMove?: [string, string] | null, animate = true) {
    const want = new Map<string, string>();
    const rows = fen.split(' ')[0].split('/');
    rows.forEach((row, ri) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) f += Number(ch);
        else {
          const color = ch === ch.toUpperCase() ? 'w' : 'b';
          want.set(FILES[f] + (8 - ri), color + ch.toLowerCase());
          f++;
        }
      }
    });
    const leftovers: PieceEl[] = [];
    const keep: PieceEl[] = [];
    for (const p of this.pieces) {
      if (want.get(p.sq) === p.key) {
        keep.push(p);
        want.delete(p.sq);
      } else leftovers.push(p);
    }
    let captured = false;
    for (const [sq, key] of want) {
      // Reutiliza una pieza igual que sobra (se anima su desplazamiento)
      let bestI = -1;
      let bestD = 99;
      leftovers.forEach((p, i) => {
        if (p.key !== key) return;
        const [ax, ay] = this.sqXY(p.sq);
        const [bx, by] = this.sqXY(sq);
        const d = Math.abs(ax - bx) + Math.abs(ay - by);
        if (d < bestD) {
          bestD = d;
          bestI = i;
        }
      });
      if (bestI >= 0) {
        const p = leftovers.splice(bestI, 1)[0];
        p.sq = sq;
        this.place(p.el, sq, animate);
        keep.push(p);
      } else {
        const el = document.createElement('img');
        el.className = 'piece';
        el.draggable = false;
        el.src = pieceDataUrl(key[1] as PieceType, key[0] as 'w' | 'b', this.accents[key[0] as 'w' | 'b']);
        el.alt = key;
        this.piecesEl.append(el);
        this.place(el, sq, false);
        if (animate) el.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: 250 });
        keep.push({ el, key, sq });
      }
    }
    for (const p of leftovers) {
      captured = true;
      if (animate) p.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = () => p.el.remove();
      else p.el.remove();
    }
    this.pieces = keep;
    for (const p of this.pieces) p.el.dataset.square = p.sq;
    if (lastMove !== undefined) this.lastMove = lastMove;
    if (animate && lastMove) this.opts.onSound?.(captured ? 'capture' : 'move');
    this.selected = null;
    this.dests = [];
    this.refreshMarks();
  }

  setHint(squares: string[]) {
    this.hintSquares = squares;
    this.refreshMarks();
  }
  setThreats(squares: string[]) {
    this.threatSquares = squares;
    this.refreshMarks();
  }

  private arrows: { from: string; to: string; color: string }[] = [];
  setArrows(a: { from: string; to: string; color?: string }[]) {
    this.arrows = a.map((x) => ({ ...x, color: x.color ?? '#38a169' }));
    this.redrawArrows();
  }
  private redrawArrows() {
    this.svg.innerHTML = '';
    for (const a of this.arrows) {
      const [x1, y1] = this.sqXY(a.from).map((v) => v * 100 + 50);
      const [x2, y2] = this.sqXY(a.to).map((v) => v * 100 + 50);
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const ex = x2 - Math.cos(ang) * 28;
      const ey = y2 - Math.sin(ang) * 28;
      const head = [
        [x2 - Math.cos(ang) * 4, y2 - Math.sin(ang) * 4],
        [ex + Math.cos(ang + Math.PI / 2) * 26, ey + Math.sin(ang + Math.PI / 2) * 26],
        [ex - Math.cos(ang + Math.PI / 2) * 26, ey - Math.sin(ang + Math.PI / 2) * 26],
      ];
      this.svg.insertAdjacentHTML(
        'beforeend',
        `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${a.color}" stroke-width="18" stroke-linecap="round" opacity=".85"/>` +
          `<polygon points="${head.map((p) => p.join(',')).join(' ')}" fill="${a.color}" opacity=".85"/>`,
      );
    }
  }

  private refreshMarks() {
    const chess = this.opts.getChess();
    const checkSq = chess.inCheck()
      ? chess
          .board()
          .flat()
          .find((p) => p && p.type === 'k' && p.color === chess.turn())?.square
      : undefined;
    for (const d of this.squaresEl.children) {
      const el = d as HTMLDivElement;
      const sq = el.dataset.square!;
      el.classList.toggle('last', !!this.lastMove && this.lastMove.includes(sq));
      el.classList.toggle('selected', this.selected === sq);
      el.classList.toggle('dest', this.dests.includes(sq));
      el.classList.toggle('dest-capture', this.dests.includes(sq) && !!chess.get(sq as Square));
      el.classList.toggle('hint', this.hintSquares.includes(sq));
      el.classList.toggle('threat', this.threatSquares.includes(sq));
      el.classList.toggle('check', checkSq === sq);
    }
  }

  shake() {
    this.el.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(0)' }],
      { duration: 350 },
    );
  }

  /** Destaca una casilla brevemente (feedback de acierto). */
  flash(sq: string, cls = 'good') {
    const el = this.squaresEl.querySelector(`[data-square="${sq}"]`) as HTMLElement | null;
    if (!el) return;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 600);
  }

  private squareAt(clientX: number, clientY: number): string | null {
    const r = this.el.getBoundingClientRect();
    const x = Math.floor(((clientX - r.left) / r.width) * 8);
    const y = Math.floor(((clientY - r.top) / r.height) * 8);
    if (x < 0 || y < 0 || x > 7 || y > 7) return null;
    return this.sqName(y * 8 + x);
  }

  private select(sq: string | null) {
    this.selected = sq;
    const chess = this.opts.getChess();
    this.dests = sq ? chess.moves({ square: sq as Square, verbose: true }).map((m) => m.to) : [];
    this.refreshMarks();
  }

  private canPick(sq: string) {
    const turn = this.opts.movable();
    const p = this.opts.getChess().get(sq as Square);
    return !!turn && !!p && p.color === turn && this.opts.getChess().turn() === turn;
  }

  private tryMove(from: string, to: string): boolean {
    const chess = this.opts.getChess();
    const moves = chess.moves({ square: from as Square, verbose: true }).filter((m) => m.to === to);
    if (!moves.length) return false;
    if (moves.some((m) => m.promotion)) {
      this.askPromotion(chess.turn(), to, (p) => this.opts.onMove(from + to + p));
    } else this.opts.onMove(from + to);
    this.select(null);
    return true;
  }

  private askPromotion(color: 'w' | 'b', to: string, done: (p: string) => void) {
    this.promo?.remove();
    const box = document.createElement('div');
    box.className = 'promo';
    const [x] = this.sqXY(to);
    box.style.left = `${x * 12.5}%`;
    for (const p of ['q', 'r', 'b', 'n'] as const) {
      const img = document.createElement('img');
      img.src = pieceDataUrl(p, color, this.accents[color]);
      img.dataset.promo = p;
      img.onpointerdown = (e) => {
        e.stopPropagation();
        box.remove();
        this.promo = null;
        done(p);
      };
      box.append(img);
    }
    this.el.append(box);
    this.promo = box;
  }

  private onDown = (e: PointerEvent) => {
    if (this.promo) return;
    const sq = this.squareAt(e.clientX, e.clientY);
    if (!sq) return;
    e.preventDefault();
    if (this.selected && this.selected !== sq && this.dests.includes(sq)) {
      this.tryMove(this.selected, sq);
      return;
    }
    if (this.canPick(sq)) {
      this.select(sq);
      const pe = this.pieces.find((p) => p.sq === sq);
      if (pe) {
        this.drag = { pe, startX: e.clientX, startY: e.clientY, moved: false };
        pe.el.classList.add('dragging');
      }
    } else this.select(null);
  };

  private onMoveEv = (e: PointerEvent) => {
    if (!this.drag) return;
    const d = this.drag;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    d.moved = true;
    const r = this.el.getBoundingClientRect();
    const s = r.width / 8;
    const x = (e.clientX - r.left) / s - 0.5;
    const y = (e.clientY - r.top) / s - 0.5;
    d.pe.el.style.transition = 'none';
    d.pe.el.style.transform = `translate(${x * 100}%, ${y * 100}%) scale(1.15)`;
  };

  private onUp = (e: PointerEvent) => {
    if (!this.drag) return;
    const d = this.drag;
    this.drag = null;
    d.pe.el.classList.remove('dragging');
    if (!d.moved) return; // tocar-tocar: se queda seleccionada
    const to = this.squareAt(e.clientX, e.clientY);
    const from = d.pe.sq;
    if (!to || to === from || !this.tryMove(from, to)) this.place(d.pe.el, from, true);
  };
}
