// Escena del mapa isométrico (PixiJS v8): terreno, ciudades, unidades, niebla y cámara táctil.
import { Application, Container, Graphics, Sprite, Text } from 'pixi.js';
import type { GameState } from '../state/store';
import { fromScreen, toScreen, diamond, TILE_H, TILE_W } from './iso';
import { drawBoat, drawCity, drawCloud, drawDecoration, drawFoam, drawForest, drawMountain, drawLighthouse, drawRuin, drawTile, drawTower, drawWreck, drawWaves, iconTexture, loadIconTexture, unitSprite, unitTexture } from './sprites';
import { climateMap, TRIBE_CLIMATE, type Climate } from './climate';
import { EMOJI_ICON } from '../assets/icons';
import { TECHS } from '../progression/techTree';
import { TRIBES, PLAYER_COLOR, PLAYER_COLOR_CSS } from '../progression/rivals';
import { MAX_CITY_LEVEL, UNITS } from '../progression/economy';
import { techById } from '../progression/techTree';
import { villageStatus } from '../world/world';
import { animate, ease, lerp } from './tween';

export class MapView {
  app!: Application;
  private world = new Container();
  private terrainLayer = new Container();
  private waveLayer = new Container();
  private territory = new Graphics();
  private markLayer = new Container();
  private labelLayer = new Container();
  private objLayer = new Container();
  private clouds = new Map<number, Graphics>();
  private waves: Graphics[] = [];
  private selection = new Graphics();
  private targets = new Graphics();
  private zoom = 1;
  private pointers = new Map<number, { x: number; y: number }>();
  private dragStart: { x: number; y: number; wx: number; wy: number; moved: boolean } | null = null;
  private pinch: { d: number; zoom: number } | null = null;
  private size = 0;
  private climate: Climate[] = [];
  onTileTap: (x: number, y: number) => void = () => {};
  /** Avisa cuando el mapa queda fuera de la vista (o vuelve a verse). */
  onLostChange: (lost: boolean) => void = () => {};
  private lost = false;
  private targetList: { x: number; y: number }[] = [];
  private interactive = true;

  static async create(parent: HTMLElement): Promise<MapView> {
    const v = new MapView();
    v.app = new Application();
    await v.app.init({
      resizeTo: parent,
      background: '#1f78b4',
      antialias: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
      preference: 'webgl',
    });
    // El mapa no necesita 60 fps: ahorra batería en tablets y móviles
    v.app.ticker.maxFPS = 40;
    parent.append(v.app.canvas);
    v.app.canvas.classList.add('map-canvas');
    v.world.addChild(v.terrainLayer, v.waveLayer, v.territory, v.markLayer, v.objLayer, v.targets, v.labelLayer);
    v.markLayer.addChild(v.selection);
    v.objLayer.sortableChildren = true;
    v.app.stage.addChild(v.world);
    v.bindInput();
    // Iconos que se dibujan en el mapa (insignias de pueblos, corona de capital)
    await Promise.all(['lock', 'crown', ...TECHS.map((t) => EMOJI_ICON[t.icon])].map((n) => loadIconTexture(n)));
    let time = 0;
    let lostTick = 0;
    v.app.ticker.add((tk) => {
      time += tk.deltaMS / 1000;
      v.waves.forEach((w, i) => (w.alpha = 0.35 + 0.35 * Math.sin(time * 1.6 + i * 1.3)));
      v.selection.alpha = 0.65 + 0.35 * Math.sin(time * 5);
      v.targets.alpha = 0.8 + 0.2 * Math.sin(time * 4);
      for (const c of v.objLayer.children) if (c.label === 'unit') c.pivot.y = Math.abs(Math.sin(time * 2.2 + c.x * 0.01)) * 3;
      // ¿Se ha perdido el mapa de vista? (se comprueba unas 4 veces por segundo)
      if (v.interactive && (lostTick += tk.deltaMS) > 250) {
        lostTick = 0;
        const lost = v.isLost();
        if (lost !== v.lost) {
          v.lost = lost;
          v.onLostChange(lost);
        }
      }
    });
    return v;
  }

  /** Portada: mundo de muestra sin etiquetas ni interacción, con la cámara a la deriva. */
  startDrift(zoom: number) {
    this.labelLayer.visible = false;
    this.interactive = false;
    this.app.canvas.style.pointerEvents = 'none';
    this.setZoom(zoom);
    const c = toScreen(this.size / 2, this.size / 2);
    let t = 0;
    this.app.ticker.add((tk) => {
      t += tk.deltaMS / 1000;
      const W = this.app.screen.width;
      const H = this.app.screen.height;
      const ox = Math.sin(t * 0.05) * 220;
      const oy = Math.sin(t * 0.037 + 1) * 90;
      this.world.x = W / 2 - (c.x + ox) * this.zoom;
      this.world.y = H * 0.52 - (c.y + oy) * this.zoom;
    });
  }

  destroy() {
    this.app.destroy(true, { children: true });
  }

  /** Pausa el render mientras otra escena tapa el mapa (ahorra batería y CPU). */
  setPaused(p: boolean) {
    if (p) this.app.stop();
    else this.app.start();
  }

  /** Construye el terreno (estático) y la niebla. */
  build(s: GameState) {
    this.size = s.world.size;
    this.climate = climateMap(s.world);
    const foam = new Graphics();
    this.terrainLayer.removeChildren().forEach((c) => c.destroy());
    this.objLayer.removeChildren().forEach((c) => c.destroy());
    this.waveLayer.removeChildren().forEach((c) => c.destroy());
    this.clouds.clear();
    this.waves = [];
    const N = s.world.size;
    const revealed = new Set(s.revealed);
    for (let d = 0; d < N * 2; d++)
      for (let x = 0; x < N; x++) {
        const y = d - x;
        if (y < 0 || y >= N) continue;
        const i = y * N + x;
        const t = s.world.terrain[i];
        const p = toScreen(x, y);
        const variant = ((x * 7 + y * 13) % 5) / 5;
        const isLand = (qx: number, qy: number) => qx >= 0 && qy >= 0 && qx < N && qy < N && s.world.terrain[qy * N + qx] !== 'water';
        let shallow = false;
        if (t === 'water') for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (isLand(x + dx, y + dy)) shallow = true;
        const cl = this.climate[i];
        this.terrainLayer.addChild(drawTile(t, p.x, p.y, variant, shallow, cl));
        if (t === 'water') drawFoam(foam, p.x, p.y, [isLand(x, y - 1), isLand(x + 1, y), isLand(x, y + 1), isLand(x - 1, y)]);
        // Detalles (deterministas) en casillas libres
        const h = (x * 73856093) ^ (y * 19349663) ^ s.world.seed;
        const free = !s.world.cities.some((c) => c.x === x && c.y === y) && !s.world.sites.some((c) => c.x === x && c.y === y);
        const iceWater = t === 'water' && cl === 'snow' && (h & 7) < 2;
        if (free && ((t === 'grass' && (h & 7) < 3) || iceWater || (t === 'water' && !shallow && (h & 15) === 0))) {
          const d = new Graphics();
          drawDecoration(d, t === 'water' ? (iceWater ? 4 : 3) : 10 + ((h >>> 4) % 4), p.x, p.y, cl);
          this.terrainLayer.addChild(d);
        }
        if (t === 'water' && (x * 3 + y * 5) % 4 === 0) {
          const w = drawWaves(p.x, p.y);
          this.waves.push(w);
          this.waveLayer.addChild(w);
        }
        if (!revealed.has(i)) {
          const c = drawCloud(p.x, p.y, i);
          c.label = 'cloud';
          c.zIndex = p.y + 5;
          this.clouds.set(i, c);
          this.objLayer.addChild(c);
        }
      }
    this.terrainLayer.addChild(foam);
    // El terreno es estático: se cachea como textura (mucho más ligero en tablets)
    this.terrainLayer.cacheAsTexture(false);
    this.terrainLayer.cacheAsTexture({ resolution: 1 });
    this.refresh(s);
  }

  /** Redibuja ciudades/unidades/rasgos y disipa la niebla nueva. */
  async refresh(s: GameState) {
    const revealed = new Set(s.revealed);
    const fresh = new Set<number>();
    for (const [i, c] of this.clouds)
      if (revealed.has(i)) {
        this.clouds.delete(i);
        fresh.add(i);
        const delay = Math.random() * 250;
        setTimeout(
          () =>
            {
              // La nube se deshace en bocanadas que salen volando
              const b = c.getLocalBounds();
              const cx = b.x + b.width / 2;
              const cy = b.y + b.height / 2;
              c.pivot.set(cx, cy);
              c.position.set(cx, cy);
              this.puffs(cx, cy, 0xffffff, 5, 34, 900);
              return animate(650, (t) => {
                if (c.destroyed) return;
                c.alpha = 1 - t;
                c.scale.set(1 + t * 0.5);
                c.zIndex = 1e6;
              }).then(() => c.destroy());
            },
          delay,
        );
      }

    for (const c of [...this.objLayer.children]) if (c.label !== 'cloud' && c.label !== 'fx') c.destroy();
    const N = s.world.size;
    for (let i = 0; i < N * N; i++) {
      const x = i % N;
      const y = Math.floor(i / N);
      const t = s.world.terrain[i];
      const p = toScreen(x, y);
      if (!revealed.has(i)) continue;
      const hasThing = s.world.cities.some((c) => c.x === x && c.y === y) || s.world.sites.some((c) => c.x === x && c.y === y);
      if (hasThing) continue;
      let g: Graphics | null = null;
      if (t === 'forest') g = drawForest(p.x, p.y, this.climate[i]);
      else if (t === 'mountain') g = drawMountain(p.x, p.y, this.climate[i]);
      if (g) {
        g.zIndex = p.y;
        this.objLayer.addChild(g);
        if (fresh.has(i)) this.popIn(g, p, 150 + Math.random() * 300);
      }
    }
    const vis = (x: number, y: number) => revealed.has(y * N + x);
    for (const c of s.world.cities) {
      if (!vis(c.x, c.y)) continue;
      const p = toScreen(c.x, c.y);
      const color = c.owner === 'player' ? PLAYER_COLOR : c.owner === null ? 0x999999 : TRIBES[c.owner].color;
      const style: Climate = c.owner === 'player' ? 'meadow' : c.owner === null ? this.climate[c.y * N + c.x] : TRIBE_CLIMATE[c.owner];
      // Puerto (construido, o en ciudades rivales grandes de la costa) y murallas de las capitales rivales
      const rival = typeof c.owner === 'number';
      const buildings = rival ? [...(c.buildings ?? []), ...(c.capital ? ['walls'] : [])] : (c.buildings ?? []);
      const wantsDock = c.owner !== null && (buildings.includes('port') || (rival && c.level >= 2));
      let dock: { x: number; y: number } | null = null;
      if (wantsDock)
        for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1]]) {
          const nx = c.x + dx;
          const ny = c.y + dy;
          if (nx >= 0 && ny >= 0 && nx < N && ny < N && s.world.terrain[ny * N + nx] === 'water') {
            const q = toScreen(nx, ny);
            dock = { x: q.x - p.x, y: q.y - p.y };
            break;
          }
        }
      const g = drawCity(p.x, p.y, c.level, color, c.capital, c.owner === null, style, { buildings, dock });
      g.pivot.set(p.x, p.y);
      g.position.set(p.x, p.y);
      g.zIndex = p.y + 1;
      g.label = `city:${c.x},${c.y}`;
      this.objLayer.addChild(g);
      if (fresh.has(c.y * N + c.x)) this.popIn(g, p, 200 + Math.random() * 300);
    }
    for (const site of s.world.sites) {
      if ((site.used && (site.kind === 'ruin' || site.kind === 'wreck')) || !vis(site.x, site.y)) continue;
      const p = toScreen(site.x, site.y);
      let g: Container =
        site.kind === 'ruin' ? drawRuin(p.x, p.y) : site.kind === 'wreck' ? drawWreck(p.x, p.y) : site.kind === 'lighthouse' ? drawLighthouse(p.x, p.y, site.used) : drawTower(p.x, p.y);
      if (site.kind === 'wreck') {
        // El pecio, algo más grande (se envuelve para que la animación de aparición no pierda la escala)
        const wrap = new Container();
        g.pivot.set(p.x, p.y);
        g.position.set(p.x, p.y);
        g.scale.set(1.35);
        wrap.addChild(g);
        g = wrap;
      }
      if (site.used && site.kind === 'tower') g.alpha = 0.55;
      g.zIndex = p.y;
      this.objLayer.addChild(g);
      if (fresh.has(site.y * N + site.x)) this.popIn(g, p, 250);
    }
    for (const u of s.units) {
      const tex = await unitTexture(UNITS[u.type].piece, PLAYER_COLOR_CSS);
      const unit = new Container();
      const base = new Graphics()
        .ellipse(3, 2, 21, 9)
        .fill({ color: 0x0b1a2a, alpha: 0.18 })
        .ellipse(0, -2, 20, 9)
        .fill({ color: PLAYER_COLOR, alpha: 0.9 })
        .ellipse(0, -2, 20, 9)
        .stroke({ width: 2, color: 0xffffff, alpha: 0.8 });
      const sp = unitSprite(tex);
      if (u.moved) sp.tint = 0xb8c2cc;
      if (s.world.terrain[u.y * N + u.x] === 'water') {
        // Embarcada: la pieza va de pie en un barquito
        sp.scale.set(0.38);
        sp.position.set(-4, -2);
        unit.addChild(drawBoat(PLAYER_COLOR), sp);
      } else unit.addChild(base, sp);
      const p = toScreen(u.x, u.y);
      unit.position.set(p.x, p.y + 4);
      unit.zIndex = p.y + 2;
      unit.label = 'unit';
      (unit as Container & { tile?: { x: number; y: number } }).tile = { x: u.x, y: u.y };
      this.objLayer.addChild(unit);
    }
    this.drawTerritory(s, revealed);
    this.drawLabels(s, revealed);
    this.updateLabelDetail();
  }

  /** Territorio de cada ciudad (radio 1) con borde del color de su tribu, como en Polytopia. */
  private drawTerritory(s: GameState, revealed: Set<number>) {
    const N = s.world.size;
    const owner = new Map<number, number>(); // casilla → color
    const sorted = [...s.world.cities].sort((a, b) => Number(b.capital) - Number(a.capital));
    for (const c of sorted) {
      if (c.owner === null) continue;
      const color = c.owner === 'player' ? PLAYER_COLOR : TRIBES[c.owner].color;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const x = c.x + dx;
          const y = c.y + dy;
          if (x < 0 || y < 0 || x >= N || y >= N) continue;
          const i = y * N + x;
          if (!owner.has(i)) owner.set(i, color);
        }
    }
    const g = this.territory;
    g.clear();
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    for (const [i, color] of owner) {
      if (!revealed.has(i)) continue;
      const x = i % N;
      const y = Math.floor(i / N);
      const p = toScreen(x, y);
      const dy = s.world.terrain[i] === 'water' ? 6 : 0;
      g.poly(diamond(p.x, p.y + dy)).fill({ color, alpha: 0.2 });
      const same = (qx: number, qy: number) => owner.get(qy * N + qx) === color && qx >= 0 && qy >= 0 && qx < N && qy < N;
      const T = [p.x, p.y + dy - hh];
      const R = [p.x + hw, p.y + dy];
      const B = [p.x, p.y + dy + hh];
      const L = [p.x - hw, p.y + dy];
      const edges: [number[], number[], boolean][] = [
        [T, R, same(x, y - 1)],
        [R, B, same(x + 1, y)],
        [B, L, same(x, y + 1)],
        [L, T, same(x - 1, y)],
      ];
      for (const [a, b, inside] of edges) if (!inside) g.moveTo(a[0], a[1]).lineTo(b[0], b[1]).stroke({ width: 4, color, alpha: 0.95, cap: 'round' });
    }
  }

  /** Nombre y barra de nivel de cada ciudad; los pueblos libres muestran su tema. */
  private labelCache = new Map<number, { key: string; box: Container }>();
  private drawLabels(s: GameState, revealed: Set<number>) {
    // Las etiquetas (texto) son caras de crear: solo se rehacen las que cambian
    this.labelLayer.removeChildren();
    const N = s.world.size;
    const alive = new Set<number>();
    for (const c of s.world.cities) {
      if (!revealed.has(c.y * N + c.x)) continue;
      const p = toScreen(c.x, c.y);
      const locked = c.owner === null && villageStatus(s, c) === 'locked';
      const key = `${s.world.seed}|${c.owner}|${c.name}|${c.level}|${locked}`;
      alive.add(c.id);
      const hit = this.labelCache.get(c.id);
      if (hit && hit.key === key) {
        this.labelLayer.addChild(hit.box);
        continue;
      }
      hit?.box.destroy({ children: true });
      const box = new Container();
      this.labelCache.set(c.id, { key, box });
      if (c.owner === null) {
        // Pueblo libre: sin nombre, solo una insignia con el icono del reto (como en Polytopia)
        // Los bloqueados (falta la tecnología) son más pequeños y discretos
        const r = locked ? 10 : 15;
        const disc = new Graphics()
          .ellipse(0, r + 2, r * 0.75, 3.5)
          .fill({ color: 0x000000, alpha: 0.18 })
          .circle(0, 2, r)
          .fill({ color: locked ? 0x1f2937 : 0xd69e2e, alpha: locked ? 0.5 : 1 })
          .circle(0, 0, r)
          .fill({ color: locked ? 0x2d3748 : 0xffffff, alpha: locked ? 0.6 : 1 })
          .circle(0, 0, r)
          .stroke({ width: 2.5, color: 0xf6c92e, alpha: locked ? 0 : 1 });
        const icon = new Sprite(iconTexture(locked ? 'lock' : EMOJI_ICON[techById(c.theme).icon]));
        icon.anchor.set(0.5);
        icon.width = icon.height = locked ? 13 : 22;
        if (locked) icon.alpha = 0.85;
        box.addChild(disc, icon);
        box.position.set(p.x, p.y - 44);
        box.label = `tile:${c.x},${c.y}`;
        this.labelLayer.addChild(box);
        continue;
      }
      // Ciudad: nombre con contorno (sin caja) y barra de nivel compacta
      const color = c.owner === 'player' ? PLAYER_COLOR : TRIBES[c.owner].color;
      const txt = new Text({
        text: c.name ?? '',
        style: { fontFamily: 'Baloo 2, Trebuchet MS, sans-serif', fontSize: 15, fontWeight: '800', fill: 0xffffff, stroke: { color: 0x14202e, width: 4, join: 'round' } },
      });
      txt.anchor.set(0.5, 0);
      txt.resolution = 2;
      const name = new Container();
      name.addChild(txt);
      if (c.capital) {
        const crown = new Sprite(iconTexture('crown'));
        crown.anchor.set(1, 0);
        crown.width = crown.height = 18;
        crown.position.set(-txt.width / 2 - 2, 1);
        name.addChild(crown);
      }
      name.label = 'name';
      const pw = 8;
      const total = MAX_CITY_LEVEL * (pw + 2) - 2;
      const pips = new Graphics().roundRect(-total / 2 - 3, 20, total + 6, 9, 4.5).fill({ color: 0x14202e, alpha: 0.75 });
      for (let i = 0; i < MAX_CITY_LEVEL; i++) pips.roundRect(-total / 2 + i * (pw + 2), 22.5, pw, 4, 2).fill({ color: i < c.level ? color : 0xffffff, alpha: i < c.level ? 1 : 0.22 });
      box.addChild(pips, name);
      box.position.set(p.x, p.y + 14);
      box.label = `tile:${c.x},${c.y}`;
      this.labelLayer.addChild(box);
    }
    for (const [id, v] of this.labelCache)
      if (!alive.has(id)) {
        v.box.destroy({ children: true });
        this.labelCache.delete(id);
      }
  }

  /** Un objeto "brota" desde el suelo (al descubrir su casilla o al construirse). */
  private popIn(o: Container, p: { x: number; y: number }, delay = 0) {
    o.pivot.set(p.x, p.y);
    o.position.set(p.x, p.y);
    o.scale.set(0.01);
    setTimeout(() => void animate(420, (t) => !o.destroyed && o.scale.set(Math.max(0.01, t)), ease.outBack), delay);
  }

  /** Bocanadas (polvo, nubes) que salen de un punto y se desvanecen. */
  puffs(x: number, y: number, color = 0xf2ece0, n = 6, dist = 26, ms = 600) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + Math.random() * 0.6;
      const r = 6 + Math.random() * 8;
      const g = new Graphics().circle(0, 0, r).fill({ color });
      g.label = 'fx';
      g.position.set(x, y);
      g.zIndex = 1e6;
      this.objLayer.addChild(g);
      const dx = Math.cos(a) * dist;
      const dy = Math.sin(a) * dist * 0.5;
      void animate(ms, (t) => {
        if (g.destroyed) return;
        g.position.set(x + dx * t, y + dy * t - t * 8);
        g.alpha = 1 - t;
        g.scale.set(1 + t * 0.6);
      }, ease.outCubic).then(() => g.destroy());
    }
  }

  /** Bocanadas sobre una casilla. */
  puffAt(x: number, y: number, color?: number, n?: number, dist?: number, ms?: number) {
    const p = toScreen(x, y);
    this.puffs(p.x, p.y + 4, color, n, dist, ms);
  }

  /** Posición actual de la cámara (para volver a ella). */
  camera() {
    return { x: this.world.x, y: this.world.y, zoom: this.zoom };
  }

  restoreCamera(c: { x: number; y: number; zoom: number }, ms = 500): Promise<void> {
    const sx = this.world.x;
    const sy = this.world.y;
    const sz = this.zoom;
    return animate(
      ms,
      (t) => {
        this.setZoom(lerp(sz, c.zoom, t));
        this.world.x = lerp(sx, c.x, t);
        this.world.y = lerp(sy, c.y, t);
      },
      ease.inOutCubic,
    );
  }

  /** Anima una unidad saltando casilla a casilla por un camino. */
  async hopUnit(from: { x: number; y: number }, path: { x: number; y: number }[]) {
    const unit = this.objLayer.children.find((c) => c.label === 'unit' && (c as Container & { tile?: { x: number; y: number } }).tile?.x === from.x && (c as Container & { tile?: { x: number; y: number } }).tile?.y === from.y);
    if (!unit) return;
    let cur = toScreen(from.x, from.y);
    for (const step of path) {
      const nxt = toScreen(step.x, step.y);
      const a = { ...cur };
      unit.zIndex = Math.max(a.y, nxt.y) + 2;
      await animate(190, (t) => {
        if (unit.destroyed) return;
        unit.position.set(lerp(a.x, nxt.x, t), lerp(a.y, nxt.y, t) + 4 - Math.sin(t * Math.PI) * 22);
        unit.scale.set(1 + Math.sin(t * Math.PI) * 0.06, 1 - Math.sin(t * Math.PI) * 0.04);
      }, ease.linear);
      if (unit.destroyed) return;
      unit.scale.set(1);
      this.puffs(nxt.x, nxt.y + 6, 0xefe6d2, 4, 18, 420);
      cur = nxt;
    }
  }

  /** Celebración sobre una ciudad: la ciudad se reconstruye, polvo y destellos del color de la tribu. */
  celebrateCity(x: number, y: number, color: number) {
    const p = toScreen(x, y);
    const city = this.objLayer.children.find((c) => c.label === `city:${x},${y}`);
    if (city) {
      city.scale.set(0.2);
      void animate(600, (t) => !city.destroyed && city.scale.set(Math.max(0.2, t)), ease.outBack);
    }
    this.puffs(p.x, p.y + 4, 0xefe6d2, 9, 46, 800);
    // Anillo que se expande y chispas
    const ring = new Graphics();
    ring.label = 'fx';
    ring.zIndex = 1e6;
    this.objLayer.addChild(ring);
    void animate(700, (t) => {
      if (ring.destroyed) return;
      ring.clear().ellipse(p.x, p.y, 20 + t * 60, 10 + t * 30).stroke({ width: 5 * (1 - t) + 1, color, alpha: 1 - t });
    }).then(() => ring.destroy());
    for (let k = 0; k < 14; k++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 50;
      const g = new Graphics().star(0, 0, 5, 5, 2.4).fill({ color: k % 2 ? 0xf8c94a : color });
      g.label = 'fx';
      g.zIndex = 1e6;
      this.objLayer.addChild(g);
      void animate(900, (t) => {
        if (g.destroyed) return;
        g.position.set(p.x + Math.cos(a) * sp * t, p.y - 20 + Math.sin(a) * sp * 0.6 * t - 50 * t + 60 * t * t);
        g.rotation = t * 6;
        g.alpha = 1 - t * t;
      }).then(() => g.destroy());
    }
  }

  select(tile: { x: number; y: number } | null) {
    this.selection.clear();
    if (!tile) return;
    const p = toScreen(tile.x, tile.y);
    this.selection.poly(diamond(p.x, p.y)).stroke({ width: 4, color: 0xffe066 });
    // Rebote al seleccionar
    const obj = this.objLayer.children.find((c) => c.label === 'unit' && c.x === p.x && c.y === p.y + 4);
    if (obj) animate(350, (t) => !obj.destroyed && obj.scale.set(1 + 0.25 * Math.sin(t * Math.PI)), ease.outCubic);
  }

  /** Lo que sobresale de su casilla (insignias, nombres, unidades) también se puede tocar. */
  private pickAt(wx: number, wy: number): { x: number; y: number } | null {
    // Con una unidad seleccionada, los puntos blancos de movimiento tienen prioridad sobre
    // etiquetas de ciudades, unidades y edificios que puedan taparlos
    if (this.targetList.length) {
      const r = Math.max(30, 26 / this.zoom);
      let best: { x: number; y: number } | null = null;
      let bd = r;
      for (const t of this.targetList) {
        const p = toScreen(t.x, t.y);
        const d = Math.hypot(wx - p.x, (wy - p.y) * 1.3);
        if (d < bd) {
          bd = d;
          best = t;
        }
      }
      if (best) return best;
      // Dentro del rombo de una casilla alcanzable también cuenta
      const f = fromScreen(wx, wy);
      const hit = this.targetList.find((t) => t.x === f.x && t.y === f.y);
      if (hit) return hit;
    }
    const inside = (c: Container, pad = 6) => {
      const b = c.getLocalBounds();
      const x0 = c.x + b.x * c.scale.x - pad;
      const y0 = c.y + b.y * c.scale.y - pad;
      return wx >= x0 && wx <= x0 + b.width * c.scale.x + pad * 2 && wy >= y0 && wy <= y0 + b.height * c.scale.y + pad * 2;
    };
    for (const c of [...this.labelLayer.children].reverse())
      if (c.label?.startsWith('tile:') && inside(c as Container)) {
        const [x, y] = c.label.slice(5).split(',').map(Number);
        return { x, y };
      }
    const units = this.objLayer.children.filter((c) => c.label === 'unit').sort((a, b) => b.zIndex - a.zIndex);
    for (const u of units) if (inside(u as Container, 0)) return (u as Container & { tile: { x: number; y: number } }).tile;
    return null;
  }

  showTargets(list: { x: number; y: number }[]) {
    this.targetList = list.map((t) => ({ x: t.x, y: t.y }));
    this.targets.clear();
    // Puntos blancos sobre las casillas alcanzables (como en Polytopia), por encima de árboles y montañas
    for (const t of list) {
      const p = toScreen(t.x, t.y);
      this.targets.poly(diamond(p.x, p.y, TILE_W * 0.9, TILE_H * 0.9)).stroke({ width: 2, color: 0xffffff, alpha: 0.5 });
      this.targets.ellipse(p.x, p.y + 3, 12, 6).fill({ color: 0x000000, alpha: 0.18 });
      this.targets.circle(p.x, p.y, 10).fill({ color: 0xffffff, alpha: 0.95 }).circle(p.x, p.y, 10).stroke({ width: 2, color: 0x2b6cb0, alpha: 0.6 });
    }
  }

  /** Centra la cámara en una casilla. */
  focus(x: number, y: number, zoom = this.zoom, ms = 600, yFrac = 0.5): Promise<void> {
    const p = toScreen(x, y);
    const sx = this.world.x;
    const sy = this.world.y;
    const sz = this.zoom;
    const W = this.app.screen.width;
    const H = this.app.screen.height;
    return animate(
      ms,
      (t) => {
        const z = lerp(sz, zoom, t);
        this.setZoom(z);
        this.world.x = lerp(sx, W / 2 - p.x * zoom, t);
        this.world.y = lerp(sy, H * yFrac - p.y * zoom, t);
      },
      ease.inOutCubic,
    );
  }

  /**
   * El mapa está «perdido» si se ve muy poco de él: el centro de la pantalla cae fuera del
   * mapa o el mapa ocupa menos de una quinta parte de la pantalla.
   */
  isLost(): boolean {
    if (!this.size) return false;
    const W = this.app.screen.width;
    const H = this.app.screen.height;
    const c = fromScreen((W / 2 - this.world.x) / this.zoom, (H / 2 - this.world.y) / this.zoom);
    const m = 1.5;
    if (c.x < -m || c.y < -m || c.x > this.size - 1 + m || c.y > this.size - 1 + m) return true;
    const b = this.terrainLayer.getBounds();
    const ix = Math.max(0, Math.min(W, b.maxX) - Math.max(0, b.minX));
    const iy = Math.max(0, Math.min(H, b.maxY) - Math.max(0, b.minY));
    return (ix * iy) / (W * H) < 0.2;
  }

  centerOn(x: number, y: number) {
    const p = toScreen(x, y);
    this.world.x = this.app.screen.width / 2 - p.x * this.zoom;
    this.world.y = this.app.screen.height / 2 - p.y * this.zoom;
  }

  getZoom() {
    return this.zoom;
  }

  /** Posición de una casilla en coordenadas de la ventana (para efectos DOM). */
  screenPos(x: number, y: number): { x: number; y: number } {
    const p = toScreen(x, y);
    const r = this.app.canvas.getBoundingClientRect();
    return { x: r.left + this.world.x + p.x * this.zoom, y: r.top + this.world.y + (p.y - 20) * this.zoom };
  }

  private setZoom(z: number) {
    this.zoom = Math.max(0.35, Math.min(2.2, z));
    this.world.scale.set(this.zoom);
    this.updateLabelDetail();
  }

  /** Al alejar la cámara se ocultan los nombres (quedan las barras de nivel y las insignias). */
  private updateLabelDetail() {
    const show = this.zoom >= 0.62;
    for (const box of this.labelLayer.children) for (const ch of (box as Container).children) if (ch.label === 'name') ch.visible = show;
  }

  private zoomAt(z: number, cx: number, cy: number) {
    const wx = (cx - this.world.x) / this.zoom;
    const wy = (cy - this.world.y) / this.zoom;
    this.setZoom(z);
    this.world.x = cx - wx * this.zoom;
    this.world.y = cy - wy * this.zoom;
  }

  private bindInput() {
    const cv = this.app.canvas;
    cv.style.touchAction = 'none';
    const local = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, local(e));
      if (this.pointers.size === 1) {
        const p = local(e);
        this.dragStart = { x: p.x, y: p.y, wx: this.world.x, wy: this.world.y, moved: false };
      } else if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: this.zoom };
        if (this.dragStart) this.dragStart.moved = true;
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, local(e));
      if (this.pinch && this.pointers.size >= 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.zoomAt((this.pinch.zoom * d) / this.pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
        return;
      }
      if (this.dragStart) {
        const p = local(e);
        const dx = p.x - this.dragStart.x;
        const dy = p.y - this.dragStart.y;
        if (Math.hypot(dx, dy) > 8) this.dragStart.moved = true;
        if (this.dragStart.moved) {
          this.world.x = this.dragStart.wx + dx;
          this.world.y = this.dragStart.wy + dy;
        }
      }
    });
    const up = (e: PointerEvent) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinch = null;
      if (this.pointers.size === 0 && this.dragStart) {
        if (!this.dragStart.moved) {
          const p = local(e);
          const wx = (p.x - this.world.x) / this.zoom;
          const wy = (p.y - this.world.y) / this.zoom;
          // Las casillas de tierra están dibujadas encima del plano: ajustamos un poco
          const t = this.pickAt(wx, wy) ?? fromScreen(wx, wy);
          if (t.x >= 0 && t.y >= 0 && t.x < this.size && t.y < this.size) this.onTileTap(t.x, t.y);
        }
        this.dragStart = null;
      }
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const r = cv.getBoundingClientRect();
        this.zoomAt(this.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX - r.left, e.clientY - r.top);
      },
      { passive: false },
    );
  }
}
