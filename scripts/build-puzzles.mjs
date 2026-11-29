#!/usr/bin/env node
// Lichess puzzle DB (CC0) → public/puzzles/<tema>/<rango>.json
// Uso:
//   node scripts/build-puzzles.mjs                       # descarga los primeros ~60 MB de Lichess
//   node scripts/build-puzzles.mjs --input db.csv[.zst]  # fichero local (completo o parcial)
//   --per-band 60  --max-bytes 60000000
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { Readable } from 'node:stream';
import { THEMES, MIN_RATING, MAX_RATING, BAND } from './themes.mjs';

const URL_DB = 'https://database.lichess.org/lichess_db_puzzle.csv.zst';
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const PER_BAND = Number(args['per-band'] ?? 60);
const MAX_BYTES = Number(args['max-bytes'] ?? 60_000_000);
const OUT = path.resolve('public/puzzles');

async function openStream() {
  let raw;
  let zst = true;
  if (args.input) {
    raw = fs.createReadStream(args.input);
    zst = args.input.endsWith('.zst');
  } else {
    console.log(`Descargando ${MAX_BYTES} bytes de ${URL_DB}…`);
    const res = await fetch(URL_DB, { headers: { Range: `bytes=0-${MAX_BYTES - 1}` } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    raw = Readable.fromWeb(res.body);
  }
  if (!zst) return raw;
  // Lichess comprime con ventana larga: usamos el binario `zstd` del sistema.
  const z = spawn('zstd', ['-dc', '--long=31'], { stdio: ['pipe', 'pipe', 'ignore'] });
  z.on('error', () => { throw new Error('Instala zstd (apt install zstd) o pasa un .csv descomprimido'); });
  raw.pipe(z.stdin);
  z.stdin.on('error', () => {}); // fichero parcial → zstd corta al final
  raw.on('error', () => z.stdin.end());
  return z.stdout;
}

const buckets = new Map(); // `${theme}/${band}` → array
const bandOf = (r) => Math.floor(r / BAND) * BAND;

const input = await openStream();
const rl = readline.createInterface({ input, crlfDelay: Infinity });
let n = 0;
for await (const line of rl) {
  if (n++ === 0 && line.startsWith('PuzzleId')) continue;
  const c = line.split(',');
  if (c.length < 8) continue;
  const [id, fen, moves, ratingS, rdS, popS, playsS, themesS] = c;
  const rating = Number(ratingS);
  if (!(rating >= MIN_RATING && rating < MAX_RATING)) continue;
  if (Number(rdS) > 90 || Number(popS) < 85 || Number(playsS) < 300) continue;
  const mv = moves.split(' ');
  if (mv.length < 2 || mv.length > 8) continue;
  const themes = themesS.split(' ');
  for (const t of THEMES) {
    if (!themes.includes(t)) continue;
    const key = `${t}/${bandOf(rating)}`;
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = []));
    b.push({ id, fen, moves: mv, rating, pop: Number(popS), plays: Number(playsS) });
  }
}
console.log(`Leídas ${n} líneas`);

fs.rmSync(OUT, { recursive: true, force: true });
const index = { generated: new Date().toISOString().slice(0, 10), band: BAND, themes: {} };
let total = 0;
for (const t of THEMES) {
  index.themes[t] = {};
  for (let r = MIN_RATING; r < MAX_RATING; r += BAND) {
    const b = (buckets.get(`${t}/${r}`) ?? [])
      .sort((a, c) => c.pop - a.pop || c.plays - a.plays)
      .slice(0, PER_BAND)
      .sort((a, c) => a.rating - c.rating);
    if (!b.length) continue;
    fs.mkdirSync(path.join(OUT, t), { recursive: true });
    // Formato compacto: [id, fen, "m1 m2 …", rating]
    fs.writeFileSync(path.join(OUT, t, `${r}.json`), JSON.stringify(b.map((p) => [p.id, p.fen, p.moves.join(' '), p.rating])));
    index.themes[t][r] = b.length;
    total += b.length;
  }
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1));
console.log(`Escritos ${total} puzzles en ${OUT}`);
