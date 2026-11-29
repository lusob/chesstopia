// Cliente UCI para Stockfish (build WASM lite single-thread, que ya es un Web Worker:
// public/engine/stockfish.js). No requiere cabeceras COOP/COEP, así que funciona en GitHub Pages.
import { Chess } from 'chess.js';
import type { Candidate } from '../progression/rivals';
import { uciToMove } from './puzzles';

export interface SearchOpts {
  movetimeMs: number;
  multiPv?: number;
  elo?: number; // undefined = fuerza completa
}

export class Engine {
  private worker: Worker;
  private ready: Promise<void>;
  private handlers: ((line: string) => void)[] = [];
  private queue: Promise<unknown> = Promise.resolve();

  constructor() {
    this.worker = new Worker(`${import.meta.env.BASE_URL}engine/stockfish.js`);
    this.worker.onmessage = (e: MessageEvent) => {
      const line = String(e.data);
      for (const h of [...this.handlers]) h(line);
    };
    this.ready = this.waitFor('uciok', () => this.send('uci')).then(() => this.isReady());
  }

  private send(cmd: string) {
    this.worker.postMessage(cmd);
  }

  private waitFor(prefix: string, start: () => void, onLine?: (l: string) => void): Promise<string> {
    return new Promise((resolve) => {
      const h = (l: string) => {
        onLine?.(l);
        if (l.startsWith(prefix)) {
          this.handlers = this.handlers.filter((x) => x !== h);
          resolve(l);
        }
      };
      this.handlers.push(h);
      start();
    });
  }

  private isReady() {
    return this.waitFor('readyok', () => this.send('isready')).then(() => undefined);
  }

  /** Devuelve las mejores jugadas (ordenadas) con su evaluación en centipeones. */
  search(fen: string, o: SearchOpts): Promise<Candidate[]> {
    const run = async () => {
      await this.ready;
      this.send('ucinewgame');
      this.send(`setoption name MultiPV value ${o.multiPv ?? 1}`);
      if (o.elo) {
        this.send('setoption name UCI_LimitStrength value true');
        this.send(`setoption name UCI_Elo value ${Math.round(o.elo)}`);
      } else this.send('setoption name UCI_LimitStrength value false');
      await this.isReady();
      const lines = new Map<number, { uci: string; score: number }>();
      const best = await this.waitFor(
        'bestmove',
        () => {
          this.send(`position fen ${fen}`);
          this.send(`go movetime ${o.movetimeMs}`);
        },
        (l) => {
          if (!l.startsWith('info') || !l.includes(' pv ')) return;
          const mpv = Number(/ multipv (\d+)/.exec(l)?.[1] ?? 1);
          const cp = / score cp (-?\d+)/.exec(l);
          const mate = / score mate (-?\d+)/.exec(l);
          const score = cp ? Number(cp[1]) : mate ? (Number(mate[1]) > 0 ? 100000 - Number(mate[1]) : -100000 - Number(mate[1])) : 0;
          const uci = / pv (\S+)/.exec(l)![1];
          lines.set(mpv, { uci, score });
        },
      );
      const bm = best.split(' ')[1];
      const sorted = [...lines.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
      if (bm && bm !== '(none)' && !sorted.some((s) => s.uci === bm)) sorted.unshift({ uci: bm, score: sorted[0]?.score ?? 0 });
      return sorted.map((s) => describe(fen, s.uci, s.score)).filter((c): c is Candidate => !!c);
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => undefined);
    return p;
  }

  dispose() {
    this.worker.terminate();
  }
}

function describe(fen: string, uci: string, scoreCp: number): Candidate | null {
  try {
    const c = new Chess(fen);
    const m = c.move(uciToMove(uci));
    return { uci, scoreCp, isCapture: !!m.captured, isCheck: c.inCheck() };
  } catch {
    return null;
  }
}

let shared: Engine | null = null;
export const getEngine = () => (shared ??= new Engine());
