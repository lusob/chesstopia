// Controlador del juego en el mapa: toques en casillas, acciones, turnos, desafío diario y tutorial.
import { MapView } from '../render/mapScene';
import { store, type Unit } from '../state/store';
import * as W from '../world/world';
import * as R from '../world/rivals';
import { dist, mulberry32, type City, type Site } from '../world/mapgen';
import { battleHelps, battleReward, WRECK_GEMS, BATTLE_RULES, CITY_BUILDINGS, cityIncome, difficultyOffset, MAX_CITY_LEVEL, maxUnits, puzzleReward, UNITS, type BattleKind, type BuildingId, type UnitType } from '../progression/economy';
import { PLAYER_COLOR, PLAYER_COLOR_CSS, TRIBES } from '../progression/rivals';
import { pieceDataUrl } from '../assets/pieces';
import { techById, type ThemeId } from '../progression/techTree';
import { dayKey, hashString } from '../chess/puzzles';
import { helpsText, t } from '../i18n';
import { button, h, modal, sheet, toast } from '../ui/dialogs';
import { sfx } from '../ui/sounds';
import { fireworks, flyStars, haptic, shake } from '../render/fx';
import { wait } from '../render/tween';
import { openPuzzle, type PuzzleResult } from './scenes/puzzle';
import { openBattle } from './scenes/battle';
import { depth, onDepthChange } from './router';

const SITE_ICON: Record<Site['kind'], string> = { ruin: '🏛', tower: '🗼', wreck: '⚓', lighthouse: '🗼' };

export class Game {
  view!: MapView;
  private selectedUnit: number | null = null;
  private tutorialEl: HTMLElement | null = null;

  async init(mapRoot: HTMLElement) {
    this.view = await MapView.create(mapRoot);
    this.view.onTileTap = (x, y) => this.tap(x, y);
    onDepthChange((d) => this.view.setPaused(d > 0));
    window.__ct = { ...(window.__ct ?? {}), game: this, store, W, R };
    // Cambió el juego de piezas (tienda): redibujar las unidades
    window.addEventListener('ct-cosmetics', () => store.state && this.refresh());
  }

  /** Carga la partida actual en el mapa. */
  load() {
    const s = store.s;
    this.view.build(s);
    const cap = W.playerCapital(s);
    this.view.centerOn(cap.x, cap.y);
    this.selectedUnit = null;
    this.view.select(null);
    this.view.showTargets([]);
    sheet(null);
    this.showTutorial();
    if (s.threat) setTimeout(() => this.threatPrompt(), 400);
  }

  /** Vuelve a encuadrar el mapa sobre tu capital. */
  async recenter() {
    if (!store.state) return;
    const cap = W.playerCapital(store.s);
    await this.view.focus(cap.x, cap.y, 1, 600);
  }

  refresh() {
    void this.view.refresh(store.s);
  }

  private afterChange(fresh?: number[]) {
    const got = W.checkAchievements(store.s);
    store.emit();
    this.refresh();
    if (fresh?.length) sfx('fog');
    for (const a of got) toast(t('ach.unlocked', { name: t(`ach.${a}`) }), 3000);
  }

  // ---------- Toques ----------
  private busy = false;
  tap(x: number, y: number) {
    if (depth() > 0 || this.busy) return;
    const s = store.s;
    // Mover unidad seleccionada
    if (this.selectedUnit !== null) {
      const u = s.units.find((v) => v.id === this.selectedUnit);
      if (u && W.moveTargets(s, u).some((p) => p.x === x && p.y === y)) {
        const from = { x: u.x, y: u.y };
        const path = W.movePath(s, u, x, y);
        let fresh: number[] | null = null;
        let lit: Site[] = [];
        store.update((st) => {
          fresh = W.moveUnit(st, u.id, x, y);
          const lh = W.claimLighthouses(st, x, y);
          lit = lh.lit;
          if (fresh) fresh.push(...lh.fresh);
        });
        haptic(10);
        this.selectedUnit = null;
        this.view.showTargets([]);
        this.view.select(null);
        sheet(null);
        // La unidad salta casilla a casilla y después se despeja la niebla
        this.busy = true;
        void this.view.hopUnit(from, path).then(() => {
          this.busy = false;
          sfx('move');
          this.view.select({ x, y });
          this.afterChange(fresh ?? []);
          this.info(x, y, false);
          for (const l of lit) {
            sfx('solved');
            this.view.celebrateCity(l.x, l.y, 0xf6e05e);
            toast(`🗼 ${t('lighthouse.lit')}`, 3200);
          }
        });
        return;
      }
    }
    this.selectedUnit = null;
    this.view.showTargets([]);
    if (!(this.lastTap?.x === x && this.lastTap?.y === y)) this.lastTapUnit = false;
    if (!W.isRevealed(s, x, y)) {
      this.view.select(null);
      sheet(null);
      return;
    }
    sfx('click');
    // Como en Polytopia: 1er toque = unidad; 2º toque en la misma casilla = ciudad/lugar
    const again = this.lastTap?.x === x && this.lastTap?.y === y && this.lastTapUnit;
    this.view.select({ x, y });
    this.info(x, y, !again);
  }

  private lastTap: { x: number; y: number } | null = null;
  private lastTapUnit = false;

  private info(x: number, y: number, selectUnit: boolean) {
    const s = store.s;
    const unit = W.unitAt(s, x, y);
    const city = W.cityAt(s, x, y);
    const site = W.siteAt(s, x, y);
    const parts: HTMLElement[] = [];
    const showUnit = !!unit && selectUnit;
    this.lastTap = { x, y };
    this.lastTapUnit = showUnit;
    if (showUnit) {
      // Barra fina (no un panel) para que se vean y se puedan tocar todos los puntos blancos
      sheet(this.unitBar(unit, x, y, !!(city || site)), 'compact');
      return;
    }
    if (city) parts.push(this.cityPanel(city));
    else if (site) parts.push(this.sitePanel(site));
    if (!parts.length) parts.push(h('div', { class: 'panel' }, h('h3', {}, t(`tile.${W.terrainAt(s, x, y)}`))));
    sheet(h('div', { class: 'sheet-inner' }, ...parts, button('✕', () => this.deselect(), 'btn icon ghost sheet-close')));
  }

  private deselect() {
    sheet(null);
    this.selectedUnit = null;
    this.view.select(null);
    this.view.showTargets([]);
  }

  private unitBar(u: Unit, x: number, y: number, hasTile: boolean): HTMLElement {
    const s = store.s;
    const targets = u.moved ? [] : W.moveTargets(s, u);
    if (!u.moved) {
      this.selectedUnit = u.id;
      this.view.showTargets(targets);
      // Si algún punto queda fuera de la zona visible, centramos la cámara en la unidad
      const safe = (p: { x: number; y: number }) => p.x > 16 && p.x < innerWidth - 16 && p.y > 90 && p.y < innerHeight - 210;
      if (!targets.every((tg) => safe(this.view.screenPos(tg.x, tg.y)))) void this.view.focus(u.x, u.y, this.view.getZoom(), 350, 0.42);
    }
    const boat = W.isWater(s, u.x, u.y);
    const msg = u.moved ? `⏳ ${t('unit.movedShort')}` : boat ? `⛵ ${t('unit.boat')}` : targets.length ? `👉 ${t('act.moveHint')}` : t('act.noMoves');
    return h(
      'div',
      { class: 'unit-bar' },
      h('img', { src: pieceDataUrl(UNITS[u.type].piece, 'w', PLAYER_COLOR_CSS), alt: '' }),
      h('div', { class: 'ub-text' }, h('b', {}, t(`unit.${u.type}`)), h('small', {}, msg)),
      hasTile ? button('🏘', () => this.info(x, y, false), 'btn icon ub-tile') : null,
      button('✕', () => this.deselect(), 'btn icon ghost'),
    );
  }

  private cityPanel(c: City): HTMLElement {
    const s = store.s;
    const p = h('div', { class: 'panel' });
    if (c.owner === 'player') {
      p.append(
        h('h3', {}, `${c.capital ? '👑' : '🏘'} ${t('tile.cityName', { name: c.name ?? '', level: c.level })}`),
        h('p', { class: 'muted small' }, c.capital && c.tribe === null ? t('tile.capital', { level: c.level }) : c.capital ? t('tile.formerCapital', { tribe: t(TRIBES[c.tribe!].key) }) : `${t('tile.cityOf')} · ${t('tile.challenge', { theme: t(`theme.${c.theme}`) })}`),
        h('div', { class: 'pips', style: `--pip:${PLAYER_COLOR_CSS}` }, ...Array.from({ length: MAX_CITY_LEVEL }, (_, i) => h('i', { class: i < c.level ? 'on' : '' }))),
        h('p', { class: 'muted' }, t('hud.income', { n: cityIncome(c.level, c.capital, c.buildings) + W.cityTrade(s, c) })),
      );
      if (W.hasBuilding(c, 'port')) {
        const partners = W.tradePartners(s, c);
        p.append(h('p', { class: partners.length ? 'good small' : 'muted small' }, partners.length ? `⚓ ${t('trade.route', { n: W.cityTrade(s, c), cities: partners.map((o) => o.name).join(', ') })}` : `⚓ ${t('trade.none')}`));
      }
      const up = W.canUpgrade(s, c);
      p.append(
        button(
          up === 'ok' ? `⬆ ${t('act.upgrade', { level: c.level + 1 })}` : up === 'max' ? t('why.max') : t('why.done'),
          () => this.upgrade(c),
          'btn primary upgrade-btn',
          up !== 'ok',
        ),
      );
      const train = h('div', { class: 'train-row' });
      for (const type of Object.keys(UNITS) as UnitType[]) {
        const why = W.canTrain(s, c, type);
        const b = button('', () => this.train(c, type), 'btn train-btn', !!why);
        b.append(h('img', { src: pieceDataUrl(UNITS[type].piece, 'w', PLAYER_COLOR_CSS), alt: '' }), `${UNITS[type].cost}★`);
        b.title = `${t(`unit.${type}`)} — ${t(`unit.${type}.desc`)}${why ? ` (${t(`why.${why}`, { n: maxUnits(W.playerCities(s).length) })})` : ''}`;
        b.dataset.unit = type;
        train.append(b);
      }
      p.append(h('p', { class: 'muted small' }, `${t('act.train')} (${s.units.length}/${maxUnits(W.playerCities(s).length)})`), train);
      // Edificios: puerto, murallas, mercado, torre vigía
      const builds = h('div', { class: 'build-row' });
      for (const b of Object.keys(CITY_BUILDINGS) as BuildingId[]) {
        const st = W.canBuild(s, c, b);
        if (st === 'notCoastal') continue;
        const def = CITY_BUILDINGS[b];
        const btn = button('', () => this.build(c, b), `btn build-btn ${st === 'have' ? 'built' : ''}`, st !== 'ok');
        btn.append(h('span', { class: 'b-ico' }, def.icon), h('span', { class: 'b-name' }, t(`build.${b}`)), h('small', {}, st === 'have' ? t('build.done') : `${def.cost} ★`));
        btn.title = t(`build.${b}.desc`);
        builds.append(btn);
      }
      p.append(h('p', { class: 'muted small' }, t('build.title')), builds);
    } else if (c.owner === null) {
      const st = W.villageStatus(s, c);
      p.append(
        h('h3', {}, `🛖 ${t('tile.village')}`),
        h('p', {}, `${techById(c.theme).icon} ${t('tile.challenge', { theme: t(`theme.${c.theme}`) })}`),
        h('p', { class: 'muted' }, st === 'locked' ? t('why.locked', { theme: t(`theme.${c.theme}`) }) : st === 'far' ? t('why.far') : st === 'rest' ? `⏳ ${t('why.rest')}` : t('hud.income', { n: cityIncome(1, false) })),
        button(`⚔ ${t('act.conquer')}`, () => this.conquer(c), 'btn primary conquer-btn', st !== 'ok'),
      );
    } else {
      const tribe = TRIBES[c.owner];
      const kind: BattleKind = c.capital ? 'final' : 'skirmish';
      const att = W.attackers(s, c);
      const helps = battleHelps(att, kind);
      p.append(
        h('h3', {}, c.capital ? `${tribe.bossIcon} ${t('tile.rivalCapital', { name: c.name ?? '', tribe: t(tribe.key) })}` : `🏘 ${t('tile.rivalCity', { name: c.name ?? '', tribe: t(tribe.key) })}`),
        h('p', { class: 'muted' }, t('battle.boss', { icon: '', elo: tribe.elo + BATTLE_RULES[kind].eloOffset + R.eloBonus(s, c.owner) + R.eloShiftFor(s, c.owner), style: t(`style.${tribe.style}`) })),
        ...(R.eloBonus(s, c.owner) ? [h('p', { class: 'muted small growth' }, t('rival.growth', { n: R.eloBonus(s, c.owner) }))] : []),
        h('p', { class: 'muted small' }, W.attackStatus(s, c) === 'ok' ? helpsText(helps) : `⏳ ${t(`why.${W.attackStatus(s, c)}`)}`),
        button(`⚔ ${t(c.capital ? 'act.battle' : 'act.skirmish')}`, () => this.battle(c), `btn primary ${c.capital ? 'battle-btn' : 'skirmish-btn'}`, W.attackStatus(s, c) !== 'ok'),
      );
    }
    return p;
  }

  private sitePanel(site: Site): HTMLElement {
    const s = store.s;
    const st = W.siteStatus(s, site);
    return h(
      'div',
      { class: 'panel' },
      h('h3', {}, `${SITE_ICON[site.kind]} ${t(`tile.${site.kind}`)}`),
      site.kind === 'lighthouse'
        ? h('p', { class: 'muted' }, site.used ? t('lighthouse.used') : t('lighthouse.desc'))
        : h('p', { class: 'muted' }, st === 'used' ? t('tile.used') : st === 'far' ? t(site.kind === 'wreck' ? 'wreck.far' : 'why.siteFar') : st === 'rest' ? `⏳ ${t('why.rest')}` : site.kind === 'ruin' ? t('ruin.once') : site.kind === 'wreck' ? t('wreck.once') : ''),
      site.kind === 'lighthouse' ? null : button(`🔎 ${t('act.explore')}`, () => this.explore(site), 'btn primary explore-btn', st !== 'ok'),
    );
  }

  // ---------- Acciones ----------
  private async zoomTo(x: number, y: number) {
    sheet(null);
    await this.view.focus(x, y, Math.max(1.6, this.view.getZoom()), 450);
  }

  private async backFromPuzzle(x: number, y: number) {
    await this.view.focus(x, y, 1, 450);
  }

  private reward(at: { x: number; y: number }, stars: number) {
    if (stars <= 0) return;
    store.update((s) => (s.stars += stars));
    flyStars(this.view.screenPos(at.x, at.y), stars);
    setTimeout(() => sfx('star'), 700);
  }

  private puzzleTarget(kind: Parameters<typeof difficultyOffset>[0], level = 1) {
    return store.s.rating.r + difficultyOffset(kind, level);
  }

  async conquer(c: City) {
    await this.zoomTo(c.x, c.y);
    openPuzzle({
      theme: c.theme,
      target: this.puzzleTarget('village'),
      title: `${techById(c.theme).icon} ${t(`theme.${c.theme}`)}`,
      subtitle: t('act.conquer'),
      reward: (r) => (r.solved ? t('puzzle.reward', { stars: puzzleReward(r.clean) }) + ' · ' + t('puzzle.captured') : ''),
      onStart: () => store.update((st) => (st.world.cities.find((x) => x.id === c.id)!.attemptTurn = st.turn)),
      onDone: async (r) => {
        await this.backFromPuzzle(c.x, c.y);
        if (!r.solved) {
          toast(t('why.rest'), 3000);
          this.refresh();
          return;
        }
        let fresh: number[] = [];
        store.update((s) => (fresh = W.captureVillage(s, c.id)));
        this.afterChange(fresh);
        this.view.celebrateCity(c.x, c.y, PLAYER_COLOR);
        toast(t('city.joined', { name: store.s.world.cities.find((x) => x.id === c.id)!.name ?? '' }), 3000);
        sfx('levelup');
        this.reward(c, puzzleReward(r.clean));
        this.tutorialAdvance(1);
      },
    });
  }

  async upgrade(c: City) {
    const s = store.s;
    if (W.canUpgrade(s, c) !== 'ok') return;
    const theme = W.upgradeTheme(s, c);
    await this.zoomTo(c.x, c.y);
    openPuzzle({
      theme,
      target: this.puzzleTarget('upgrade', c.level),
      title: t('act.upgrade', { level: c.level + 1 }),
      subtitle: t(`theme.${theme}`),
      reward: (r) => `${t('puzzle.reward', { stars: puzzleReward(r.clean, c.level) })} · ${t('puzzle.upgraded', { level: c.level + 1 })}`,
      // Un intento por turno: se gasta al empezar
      onStart: () => store.update((st) => (st.world.cities.find((x) => x.id === c.id)!.upgradedTurn = st.turn)),
      onDone: async (r) => {
        await this.backFromPuzzle(c.x, c.y);
        if (!r.solved) return;
        let fresh: number[] = [];
        store.update((st) => (fresh = W.upgradeCity(st, c.id)));
        this.afterChange(fresh);
        this.view.celebrateCity(c.x, c.y, PLAYER_COLOR);
        sfx('levelup');
        if (c.level + 1 >= 3) fireworks(1800);
        this.reward(c, puzzleReward(r.clean, c.level));
      },
    });
  }

  build(c: City, b: BuildingId) {
    let fresh: number[] | null = null;
    store.update((s) => (fresh = W.build(s, c.id, b)));
    if (!fresh) return;
    sfx('levelup');
    haptic(20);
    this.afterChange(fresh);
    this.view.celebrateCity(c.x, c.y, PLAYER_COLOR);
    toast(t('build.built', { name: t(`build.${b}`), city: c.name ?? '' }), 2600);
    const partners = b === 'port' ? W.tradePartners(store.s, c) : [];
    if (partners.length) setTimeout(() => toast(`⚓ ${t('trade.new', { a: c.name ?? '', b: partners[0].name ?? '' })}`, 3500), 1200);
    this.info(c.x, c.y, false);
  }

  train(c: City, type: UnitType) {
    let u: Unit | null = null;
    store.update((s) => (u = W.trainUnit(s, c.id, type)));
    if (!u) return;
    sfx('levelup');
    haptic(20);
    this.afterChange();
    this.view.puffAt(c.x, c.y, 0xffffff, 7, 30, 600);
    this.info(c.x, c.y, false);
    this.tutorialAdvance(2);
  }

  async explore(site: Site) {
    const s = store.s;
    if (W.siteStatus(s, site) !== 'ok') return;
    const theme = s.techs[Math.floor(Math.random() * s.techs.length)];
    await this.zoomTo(site.x, site.y);
    const isTower = site.kind === 'tower';
    openPuzzle({
      theme,
      target: this.puzzleTarget(isTower ? 'tower' : 'ruin'),
      title: t(`tile.${site.kind}`),
      subtitle: t(`theme.${theme}`),
      onStart: () =>
        store.update((st) => {
          const sv = st.world.sites.find((x) => x.id === site.id)!;
          // Las ruinas solo se pueden explorar una vez; la torre, una vez por turno
          if (isTower) sv.attemptTurn = st.turn;
          else sv.used = true;
        }),
      onDone: async (r) => {
        await this.backFromPuzzle(site.x, site.y);
        if (!r.solved) {
          toast(t(isTower ? 'why.rest' : site.kind === 'wreck' ? 'wreck.sunk' : 'ruin.collapsed'), 3000);
          this.refresh();
          return;
        }
        let fresh: number[] = [];
        let msg = '';
        let stars = 0;
        store.update((st) => {
          const sv = st.world.sites.find((x) => x.id === site.id)!;
          sv.used = true;
          if (site.kind === 'wreck') {
            stars = 3 + Math.floor(mulberry32(st.turn * 17 + site.id)() * 4);
            st.gems += WRECK_GEMS;
            msg = t('wreck.reward', { n: stars });
          } else if (isTower) {
            st.gems += 2;
            fresh = W.revealAround(st, site.x, site.y, 4);
            msg = t('tower.reward');
          } else {
            const roll = mulberry32(st.turn * 31 + site.id)();
            if (roll < 0.5) {
              stars = 5 + Math.floor(roll * 10);
              msg = t('ruin.stars', { n: stars });
            } else if (roll < 0.8) {
              st.gems += 1;
              msg = t('ruin.gem');
            } else {
              fresh = W.revealAround(st, site.x, site.y, 5);
              msg = t('ruin.map');
            }
          }
        });
        this.afterChange(fresh);
        this.reward(site, stars);
        toast(msg, 3000);
        sfx('solved');
      },
    });
  }

  async battle(c: City) {
    const s = store.s;
    if (c.owner === null || c.owner === 'player') return;
    const tribeId = c.owner;
    const kind: BattleKind = c.capital ? 'final' : 'skirmish';
    const att = W.attackers(s, c);
    if (W.attackStatus(s, c) !== 'ok') return;
    await this.zoomTo(c.x, c.y);
    const stake = [...att].sort((a, b) => UNITS[b.type].cost - UNITS[a.type].cost)[0];
    const bonus = R.eloBonus(s, tribeId) + R.eloShiftFor(s, tribeId);
    openBattle(tribeId, kind, battleHelps(att, kind), stake.type, () => store.update((st) => W.startBattle(st, c.id)), async (o) => {
      await this.backFromPuzzle(c.x, c.y);
      if (o === 'lose') {
        let lost: UnitType | null = null;
        store.update((st) => (lost = W.loseBattle(st, c.id)));
        if (lost) toast(t('battle.unitLost', { unit: t(`unit.${lost}`) }), 3500);
        this.afterChange();
        return;
      }
      store.update((st) => (st.pending = null));
      if (o !== 'win') {
        this.afterChange();
        return;
      }
      let fresh: number[] = [];
      store.update((st) => {
        if (kind === 'final') W.conquerTribe(st, tribeId);
        else fresh = W.conquerRivalVillage(st, c.id);
      });
      const taken = kind === 'final' ? store.s.world.cities.filter((x) => x.owner === 'player' && (x.id === c.id || x.tribe === tribeId)) : [c];
      this.afterChange(kind === 'final' ? [1] : fresh);
      for (const tc of taken) this.view.celebrateCity(tc.x, tc.y, PLAYER_COLOR);
      const prize = battleReward(kind, TRIBES[tribeId].elo + BATTLE_RULES[kind].eloOffset + bonus);
      store.update((st) => (st.gems += prize.gems));
      this.reward(c, prize.stars);
      if (store.s.campaignWon) {
        fireworks(4000);
        toast(t('campaign.won'), 6000);
      }
    }, bonus);
  }

  async endTurn() {
    sheet(null);
    this.selectedUnit = null;
    this.view.showTargets([]);
    let inc = 0;
    store.update((s) => (inc = W.endTurn(s)));
    this.refresh();
    for (const c of W.playerCities(store.s)) {
      flyStars(this.view.screenPos(c.x, c.y), Math.min(4, cityIncome(c.level, c.capital, c.buildings) + W.cityTrade(store.s, c)));
      await wait(60);
    }
    sfx('star');
    toast(t('turn.income', { n: store.s.turn, stars: inc }));
    this.tutorialAdvance(4);
    // Turno de las tribus rivales
    let events: R.RivalEvent[] = [];
    store.update((s) => (events = R.rivalTurn(s)));
    if (!events.length) return;
    this.afterChange();
    const cam = this.view.camera();
    let moved = false;
    for (const e of events.filter((x) => x.kind !== 'raid').slice(0, 3)) {
      await wait(400);
      const c = store.s.world.cities.find((x) => x.id === e.cityId)!;
      // Si se ve en el mapa, la cámara va a mirarlo un momento
      if (store.s.revealed.includes(c.y * store.s.world.size + c.x)) {
        moved = true;
        await this.view.focus(c.x, c.y, Math.max(1, this.view.getZoom()), 550);
        this.view.celebrateCity(c.x, c.y, TRIBES[e.tribe].color);
        sfx(e.kind === 'repelled' ? 'good' : 'fog');
        toast(this.rivalEventText(e), 4000);
        await wait(900);
      } else toast(this.rivalEventText(e), 4000);
    }
    if (moved && !store.s.threat) await this.view.restoreCamera(cam);
    if (store.s.threat) {
      await wait(600);
      await this.threatPrompt();
    }
  }

  private rivalEventText(e: R.RivalEvent): string {
    const s = store.s;
    const tr = TRIBES[e.tribe];
    const c = s.world.cities.find((x) => x.id === e.cityId)!;
    const vars = { icon: tr.bossIcon, tribe: t(tr.key), name: c.name ?? '', level: c.level, n: R.eloBonus(s, e.tribe) };
    return t(`rival.${e.kind}`, vars);
  }

  /** Aviso de ataque rival: no se puede cerrar, hay que defender la ciudad. */
  async threatPrompt() {
    const s = store.s;
    const th = s.threat;
    if (!th || depth() > 0 || document.querySelector('.raid-box')) return;
    const c = s.world.cities.find((x) => x.id === th.cityId);
    if (!c || c.owner !== 'player') {
      store.update((st) => (st.threat = null));
      return;
    }
    const tr = TRIBES[th.tribe];
    sheet(null);
    await this.view.focus(c.x, c.y, Math.max(1.3, this.view.getZoom()), 500);
    sfx('drum');
    haptic([80, 60, 80]);
    let close = () => {};
    const box = h(
      'div',
      { class: 'raid-box', style: `--tc:${tr.colorCss}` },
      h('div', { class: 'boss-big' }, tr.bossIcon),
      h('h2', {}, t('raid.title', { name: c.name ?? '' })),
      h('p', { class: 'raid-by' }, t('raid.by', { icon: '', tribe: t(tr.key) })),
      h('p', {}, t('raid.desc')),
      h('p', { class: 'muted small' }, t('raid.tip')),
      button(t('raid.defend'), () => (close(), this.defend()), 'btn primary big defend-btn'),
    );
    close = modal(box, { dismissable: false, cls: 'raid' });
    shake(box, 8, 500);
  }

  async defend() {
    const s = store.s;
    const th = s.threat;
    if (!th) return;
    const c = s.world.cities.find((x) => x.id === th.cityId)!;
    const tr = TRIBES[th.tribe];
    await this.zoomTo(c.x, c.y);
    openPuzzle({
      theme: c.theme,
      target: s.rating.r,
      title: `🛡 ${t('raid.subtitle', { name: c.name ?? '' })}`,
      subtitle: `${tr.bossIcon} ${t(tr.key)} · ${techById(c.theme).icon} ${t(`theme.${c.theme}`)}`,
      reward: (r) => (r.solved ? t('puzzle.reward', { stars: puzzleReward(r.clean) }) : ''),
      onStart: () => store.update((st) => st.threat && (st.threat.started = true)),
      onDone: async (r) => {
        await this.backFromPuzzle(c.x, c.y);
        if (r.solved) {
          store.update((st) => R.repelThreat(st));
          toast(t('raid.won', { name: c.name ?? '', tribe: t(tr.key) }), 3500);
          sfx('levelup');
          this.reward(c, puzzleReward(r.clean));
          this.afterChange();
          return;
        }
        store.update((st) => R.loseCity(st));
        sfx('lose');
        this.view.puffAt(c.x, c.y, 0x6b6b6b, 10, 50, 900);
        toast(t('raid.lost', { name: c.name ?? '', tribe: t(tr.key) }), 5000);
        this.afterChange();
      },
    });
  }

  // ---------- Desafío diario y modo infinito ----------
  daily() {
    const s = store.s;
    const today = dayKey();
    if (s.daily.last === today) {
      toast(t('daily.done', { n: s.daily.streak }), 3000);
      return;
    }
    if (s.daily.tried === today) {
      toast(t('daily.triedToday'), 3000);
      return;
    }
    const hsh = hashString(today);
    const theme: ThemeId = s.techs[hsh % s.techs.length];
    openPuzzle({
      theme,
      target: this.puzzleTarget('daily') + 50,
      title: `🔥 ${t('daily.title')}`,
      subtitle: `${t(`theme.${theme}`)} · ${t('daily.streak', { n: s.daily.streak })}`,
      reward: () => '+5 ★ +1 💎',
      onStart: () => store.update((st) => (st.daily.tried = today)),
      onDone: (r) => {
        if (!r.solved) {
          // Fallar el desafío rompe la racha
          store.update((st) => (st.daily.streak = 0));
          toast(t('daily.failed'), 3500);
          return;
        }
        const y = new Date();
        y.setDate(y.getDate() - 1);
        store.update((st) => {
          st.daily.streak = st.daily.last === dayKey(y) ? st.daily.streak + 1 : 1;
          st.daily.best = Math.max(st.daily.best, st.daily.streak);
          st.daily.last = today;
          st.stars += 5;
          st.gems += 1;
        });
        const el = document.querySelector('.daily-btn')?.getBoundingClientRect();
        if (el) flyStars({ x: el.left, y: el.top }, 5);
        toast(t('daily.reward', { stars: 5, n: store.s.daily.streak }), 3000);
        this.afterChange();
      },
    });
  }

  infinite() {
    const next = () => {
      const s = store.s;
      const theme = s.techs[Math.floor(Math.random() * s.techs.length)];
      openPuzzle({
        theme,
        target: s.rating.r,
        title: `♾ ${t('infinite.title')}`,
        subtitle: t(`theme.${theme}`),
        reward: () => '+1 ★',
        onDone: (r: PuzzleResult) => {
          if (r.solved) store.update((st) => (st.stars += 1));
          this.afterChange();
          next();
        },
      });
    };
    next();
  }

  // ---------- Tutorial guiado ----------
  showTutorial() {
    this.tutorialEl?.remove();
    const step = store.s.tutorialStep;
    if (step > 4) return;
    const el = h('div', { class: 'tutorial' }, h('p', {}, t(`tut.${step}`)), button(t('tut.next'), () => this.tutorialAdvance(step), 'btn small'));
    document.getElementById('app')!.append(el);
    this.tutorialEl = el;
  }

  tutorialAdvance(fromStep: number) {
    if (store.s.tutorialStep > fromStep) return;
    store.update((st) => (st.tutorialStep = fromStep + 1));
    this.showTutorial();
  }

  /** Útil para tests e2e: casilla de un pueblo conquistable. */
  firstConquerable(): City | undefined {
    const s = store.s;
    return s.world.cities.filter((c) => c.owner === null && W.villageStatus(s, c) === 'ok').sort((a, b) => dist(a, W.playerCapital(s)) - dist(b, W.playerCapital(s)))[0];
  }
}

export const MAX_LEVEL = MAX_CITY_LEVEL;
