// Copia el build WASM "lite single-thread" de Stockfish a public/engine/ (no requiere COOP/COEP).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'node_modules/stockfish/src');
const out = path.join(root, 'public/engine');
fs.mkdirSync(out, { recursive: true });
const js = fs.readdirSync(src).find((f) => /lite-single-[0-9a-f]+\.js$/.test(f));
if (!js) throw new Error('No se encontró stockfish lite-single en node_modules/stockfish');
fs.copyFileSync(path.join(src, js), path.join(out, 'stockfish.js'));
fs.copyFileSync(path.join(src, js.replace(/\.js$/, '.wasm')), path.join(out, 'stockfish.wasm'));
console.log('Stockfish copiado:', js);
