#!/usr/bin/env node
// Prueba de humo con Playwright: juega un puzzle, captura un pueblo y arranca una batalla.
// Uso: npm run build && npm run preview  (en otra terminal)  →  npm run e2e [-- URL]
// Usa el Chromium de Playwright o, si no está instalado, Chrome del sistema (CHROME_PATH).
import fs from 'node:fs';
import path from 'node:path';
import { chromium, devices } from 'playwright';

const URL = process.argv[2] ?? 'http://localhost:4173/chesstopia/';
const OUT = path.resolve('shots');
fs.mkdirSync(OUT, { recursive: true });

const candidates = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/snap/bin/chromium'].filter(Boolean);
async function launch() {
  try {
    return await chromium.launch();
  } catch {
    const exe = candidates.find((p) => fs.existsSync(p));
    if (!exe) throw new Error('No hay Chromium: ejecuta `npx playwright install chromium` o define CHROME_PATH');
    return chromium.launch({ executablePath: exe });
  }
}

const VIEWPORTS = {
  ipad: { ...devices['iPad (gen 7) landscape'], locale: 'es-ES' },
  mobile: { ...devices['Pixel 7'], locale: 'en-US' },
};

async function clickSquare(page, sq) {
  const box = await page.locator(`.sq[data-square="${sq}"]`).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function run(name, device) {
  const browser = await launch();
  const ctx = await browser.newContext({ ...device, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(90_000); // Chrome sin GPU renderiza el mapa por software: va lento
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  try {
    await steps(name, page, errors);
  } catch (e) {
    await page.screenshot({ path: `${OUT}/${name}-FAIL.png` });
    console.error(errors.join('\n'), await page.evaluate(() => [...document.querySelectorAll('.scene')].map((e) => e.className + ' ' + JSON.stringify(e.dataset))));
    throw e;
  } finally {
    await browser.close();
  }
}

async function steps(name, page, errors) {
  // Portada
  await page.goto(URL);
  await page.waitForSelector('.cover .new-game');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/${name}-0-cover.png` });
  // Idioma según el navegador
  const want = name === 'ipad' ? 'es' : 'en';
  const lang = await page.evaluate(() => document.documentElement.lang);
  if (lang !== want) throw new Error(`${name}: idioma ${lang}, se esperaba ${want}`);
  const newGameText = await page.locator('.cover .new-game').innerText();
  if (!newGameText.includes(want === 'es' ? 'Nueva partida' : 'New game')) throw new Error(`${name}: portada sin traducir (${newGameText})`);
  // Nueva partida → pantalla de ajustes (nivel de los jefes) y guía
  await page.locator('.cover .new-game').click();
  await page.waitForSelector('.settings-scene .elo-slider');
  await page.locator('.elo-slider').fill('1600');
  const firstBoss = await page.locator('.boss-chip b').first().innerText();
  if (firstBoss !== '1200') throw new Error(`${name}: con ELO 1600 el primer jefe debería ser 1200 (${firstBoss})`);
  await page.locator('.guide-link').click();
  await page.waitForSelector('.guide-scene .guide-sec[open]');
  await page.locator('.guide-scene .close-btn').click();
  await page.locator('.settings-scene .close-btn').click();
  await page.goto(`${URL}?seed=42`);
  await page.waitForFunction(() => window.__ct?.game && window.__ct.store.state);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${name}-1-map.png` });

  // 1) Tocar un pueblo conquistable y abrir su puzzle
  const v = await page.evaluate(() => {
    const c = window.__ct.game.firstConquerable();
    window.__ct.game.view.centerOn(c.x, c.y);
    const p = window.__ct.game.view.screenPos(c.x, c.y);
    return { id: c.id, x: p.x, y: p.y + 20 * window.__ct.game.view.getZoom() };
  });
  await page.mouse.click(v.x, v.y);
  await page.locator('.conquer-btn').click();
  await page.waitForSelector('.puzzle-scene[data-ready="1"]', { timeout: 15000, state: 'attached' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}-2-puzzle.png` });

  // 2) Resolver el puzzle tocando casillas (tocar-tocar)
  for (let i = 0; i < 8; i++) {
    if (await page.locator('.puzzle-scene[data-finished]').count()) break;
    const exp = await page.evaluate(() => window.__ct.puzzle.expected);
    await clickSquare(page, exp.slice(0, 2));
    await clickSquare(page, exp.slice(2, 4));
    if (exp.length > 4) await page.locator(`.promo img[data-promo="${exp[4]}"]`).dispatchEvent('pointerdown');
    await page.waitForTimeout(1200);
  }
  const finished = await page.locator('.puzzle-scene').getAttribute('data-finished');
  if (finished !== 'solved') throw new Error(`${name}: el puzzle no se resolvió (${finished})`);
  await page.screenshot({ path: `${OUT}/${name}-3-solved.png` });
  await page.locator('.continue-btn').click();
  await page
    .waitForFunction((id) => window.__ct.store.state.world.cities.find((c) => c.id === id).owner === 'player', v.id, { timeout: 15000 })
    .catch(() => {
      throw new Error(`${name}: el pueblo no se capturó`);
    });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/${name}-4-captured.png` });

  // 3) Batalla: colocamos una unidad junto a la capital rival más débil y la desafiamos
  const cap = await page.evaluate(() => {
    const { store, game } = window.__ct;
    const s = store.state;
    const c = s.world.cities.find((x) => x.capital && x.tribe === 0);
    store.update((st) => {
      const N = st.world.size;
      const spots = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]
        .map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))
        .filter((p) => p.x >= 0 && p.y >= 0 && p.x < N && p.y < N && st.world.terrain[p.y * N + p.x] !== 'water' && !st.world.cities.some((q) => q.x === p.x && q.y === p.y) && !st.units.some((u) => u.x === p.x && u.y === p.y));
      // Tres unidades: dan un «deshacer»
      ['queen', 'pawn', 'pawn'].forEach((type, i) => st.units.push({ id: 999 - i, type, x: spots[i].x, y: spots[i].y, moved: false }));
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const i = (c.y + dy) * N + (c.x + dx);
        if (c.x + dx >= 0 && c.y + dy >= 0 && c.x + dx < N && c.y + dy < N && !st.revealed.includes(i)) st.revealed.push(i);
      }
    });
    game.load();
    game.view.centerOn(c.x, c.y);
    const p = game.view.screenPos(c.x, c.y);
    return { x: p.x, y: p.y + 20 * game.view.getZoom() };
  });
  await page.waitForTimeout(500);
  await page.mouse.click(cap.x, cap.y);
  await page.locator('.battle-btn').click();
  await page.locator('.start-battle').click();
  await page.waitForSelector('.battle-scene[data-ready="1"]', { state: 'attached' });
  await page.waitForTimeout(500);
  // Batalla final: 10 minutos y sin pistas
  if (!(await page.locator('.battle-scene.final').count())) throw new Error(`${name}: la capital no abrió una batalla final`);
  if (await page.locator('.battle-scene .helps button', { hasText: /Pista|Hint/ }).count()) throw new Error(`${name}: la batalla final no debería tener pistas`);
  const color = await page.evaluate(() => window.__ct.battle.playerColor);
  if (color === 'b') await page.waitForFunction(() => window.__ct.battle.chess.history().length === 1, null, { timeout: 30000 });
  const mv = await page.evaluate(() => {
    const m = window.__ct.battle.chess.moves({ verbose: true }).find((x) => ['e2e4', 'e7e5'].includes(x.from + x.to)) ?? window.__ct.battle.chess.moves({ verbose: true })[0];
    return m.from + m.to;
  });
  const before = await page.evaluate(() => window.__ct.battle.chess.history().length);
  await clickSquare(page, mv.slice(0, 2));
  await clickSquare(page, mv.slice(2, 4));
  await page.waitForFunction((n) => window.__ct.battle.chess.history().length >= n + 2, before, { timeout: 30000 });
  await page.screenshot({ path: `${OUT}/${name}-5-battle.png` });
  // Deshacer: vuelve a la posición de antes de tu jugada y se gasta
  const undoBtn = page.locator('.battle-scene .undo-btn');
  await page.waitForFunction(() => !document.querySelector('.battle-scene .undo-btn')?.disabled, null, { timeout: 10000 });
  await undoBtn.click();
  const after = await page.evaluate(() => window.__ct.battle.chess.history().length);
  if (after !== before) throw new Error(`${name}: deshacer dejó ${after} jugadas, esperaba ${before}`);
  if (!(await undoBtn.isDisabled())) throw new Error(`${name}: el deshacer debería quedar gastado`);
  await page.screenshot({ path: `${OUT}/${name}-6-undo.png` });

  if (errors.length) throw new Error(`${name}: errores en la página:\n${errors.join('\n')}`);
  console.log(`✔ ${name}: puzzle resuelto, pueblo capturado y el jefe respondió (${mv})`);
}

for (const [name, dev] of Object.entries(VIEWPORTS)) await run(name, dev);
console.log(`Capturas en ${OUT}`);
