// Portada / menú principal.
import { setRich } from '../../assets/icons';
import { newGameState, store, type GameState } from '../../state/store';
import { generateWorld } from '../../world/mapgen';
import * as W from '../../world/world';
import { rivalTurn } from '../../world/rivals';
import { MapView } from '../../render/mapScene';
import { deleteSave, exportSave, importSave } from '../../state/save';
import { getLang, setLang, t } from '../../i18n';
import { button, confirmDialog, h, toast } from '../../ui/dialogs';
import { setSoundEnabled, sfx } from '../../ui/sounds';
import { TRIBES } from '../../progression/rivals';
import { pop, push } from '../router';
import { openStats } from './stats';
import { openSettings } from './settings';
import { openGuide } from './guide';
import { bossElo, lastSettings, rememberSettings, type Settings } from '../../state/settings';

declare const __APP_VERSION__: string;

export interface MenuActions {
  newGame: (settings: Settings) => void;
  continueGame: () => void;
  loadState: (s: import('../../state/store').GameState) => void;
  daily: () => void;
  infinite: () => void;
}

export function openMenu(a: MenuActions) {
  const s = store.state;
  const has = !!s;
  const file = h('input', { type: 'file', accept: 'application/json', style: 'display:none' }) as HTMLInputElement;
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      const st = await importSave(f);
      pop();
      a.loadState(st);
      toast(t('menu.importOk'));
    } catch {
      toast(t('menu.importBad'));
    }
  });
  const soundBtn = h('button', { class: 'icon-disc', 'aria-label': t('menu.sound') }) as HTMLButtonElement;
  const soundLabel = () => (setRich(soundBtn, store.state?.sound === false ? '🔇' : '🔊'));
  soundBtn.addEventListener('click', () => {
    if (!store.state) return;
    store.update((st) => (st.sound = !st.sound));
    setSoundEnabled(store.s.sound);
    sfx('click');
    soundLabel();
  });
  soundLabel();

  const logo = h(
    'h1',
    { class: 'wordmark', 'aria-label': t('app.title') },
    h('span', { class: 'crown' }, '👑'),
    h('span', { class: 'w1' }, 'Chess'),
    h('span', { class: 'w2' }, 'Topia'),
  );

  const roundBtn = (icon: string, label: string, onClick: () => void, cls = '') =>
    h('button', { class: `round-btn ${cls}`, onclick: () => (sfx('click'), onClick()) }, h('span', { class: 'disc' }, icon), h('span', { class: 'lbl' }, label));

  const newGameBtn = button(
    `✨ ${t('menu.new')}`,
    async () => {
      if (has && !(await confirmDialog(t('menu.newConfirm')))) return;
      // Primero los ajustes de la partida (nivel de los jefes, reloj, mapa…)
      openSettings({
        mode: 'new',
        initial: lastSettings(),
        onDone: (st) => {
          rememberSettings(st);
          deleteSave();
          pop(); // ajustes
          pop(); // portada
          a.newGame(st);
        },
      });
    },
    has ? 'btn big new-game secondary' : 'btn primary big new-game play-btn',
  );

  // Botón principal: continuar (con un resumen de la partida) o empezar
  const actions = h(
    'div',
    { class: 'cover-actions' },
    s
      ? (() => {
          const b = button('', () => (pop(), a.continueGame()), 'btn primary big continue-game play-btn');
          b.append(
            h('span', {}, `▶ ${t('menu.continue')}`),
            h('small', {}, `${t('hud.turnLabel')} ${s.turn}   🏘 ${W.playerCities(s).length}   👑 ${s.battlesWon.length}/${TRIBES.length}   ★ ${s.stars}`),
          );
          return b;
        })()
      : null,
    newGameBtn,
  );

  const rounds = has
    ? h(
        'div',
        { class: 'cover-rounds' },
        roundBtn('🔥', t('menu.daily'), () => (pop(), a.continueGame(), a.daily()), 'daily'),
        store.s.campaignWon ? roundBtn('♾', t('menu.infinite'), () => (pop(), a.continueGame(), a.infinite())) : null,
        roundBtn('📊', t('menu.stats'), () => openStats()),
      )
    : null;

  const tribes = h(
    'div',
    { class: 'cover-tribes' },
    h('div', { class: 'tribes-title' }, t('cover.tribes', { n: TRIBES.length })),
    h(
      'div',
      { class: 'tribe-row' },
      ...TRIBES.map((tr, i) => {
        const elo = bossElo(tr.elo, s?.settings ?? lastSettings());
        return h('div', { class: 'tribe', style: `--c:${tr.colorCss};--i:${i}`, title: `${t(tr.key)} · ELO ${elo}` }, h('span', { class: 'face' }, tr.bossIcon), h('small', {}, String(elo)));
      }),
    ),
  );

  const world = h('div', { class: 'cover-world' });
  const el = h(
    'div',
    { class: 'cover' },
    world,
    h('div', { class: 'cover-shade' }),
    h(
      'div',
      { class: 'cover-top' },
      h('span', { class: 'spacer' }),
      h('button', { class: 'icon-disc guide-btn', 'aria-label': t('menu.guide'), title: t('menu.guide'), onclick: () => (sfx('click'), openGuide()) }, '📖'),
      has
        ? h('button', {
            class: 'icon-disc settings-btn',
            'aria-label': t('menu.settings'),
            title: t('menu.settings'),
            onclick: () => {
              sfx('click');
              openSettings({
                mode: 'game',
                initial: store.s.settings,
                onDone: (st) => {
                  st.mapSize = store.s.settings.mapSize; // el mapa no cambia a mitad de partida
                  store.update((g) => (g.settings = st));
                  rememberSettings(st);
                  pop();
                  pop(); // vuelve a la portada redibujada con los nuevos ELO
                  openMenu(a);
                  toast(t('settings.saved'));
                },
              });
            },
          }, '⚙')
        : null,
      has ? h('button', { class: 'icon-disc', 'aria-label': t('menu.export'), title: t('menu.export'), onclick: () => exportSave(store.s) }, '💾') : null,
      h('button', { class: 'icon-disc', 'aria-label': t('menu.import'), title: t('menu.import'), onclick: () => file.click() }, '📂'),
      has ? soundBtn : null,
      h('button', { class: 'icon-disc lang-btn', 'aria-label': t('menu.lang'), title: t('menu.lang'), onclick: () => (setLang(getLang() === 'es' ? 'en' : 'es', true), location.reload()) }, getLang() === 'es' ? 'EN' : 'ES'),
    ),
    h('div', { class: 'cover-logo' }, logo, h('p', { class: 'tagline' }, t('app.tagline'))),
    h('div', { class: 'cover-spacer' }),
    actions,
    rounds,
    tribes,
    h('footer', { class: 'cover-foot' }, t('cover.credits', { v: __APP_VERSION__ })),
    file,
  );
  // El mundo de fondo se monta cuando la portada ya está en pantalla
  let view: MapView | null = null;
  let gone = false;
  void showcaseWorld(world).then((v) => {
    if (gone) return v?.destroy();
    view = v;
  });
  push({ el, destroy: () => ((gone = true), view?.destroy()) });
}

/** Un mundo de muestra ya avanzado (todas las tribus, ciudades crecidas, unidades) para la portada. */
function showcaseState(): GameState {
  const st = newGameState(generateWorld(424242));
  st.revealed = st.world.terrain.map((_, i) => i);
  for (let i = 0; i < 26; i++) {
    W.endTurn(st);
    rivalTurn(st);
  }
  st.threat = null;
  // Tu tribu también ha crecido: algunos pueblos cercanos y la capital mejorada
  const cap = W.playerCapital(st);
  const near = st.world.cities.filter((c) => c.owner === null).sort((a, b) => Math.hypot(a.x - cap.x, a.y - cap.y) - Math.hypot(b.x - cap.x, b.y - cap.y));
  near.slice(0, 3).forEach((c, i) => {
    W.captureVillage(st, c.id);
    c.level = 1 + (i % 3);
  });
  cap.level = 4;
  const spots = [
    [1, 1],
    [-1, 2],
    [2, -1],
  ];
  (['knight', 'rook', 'queen'] as const).forEach((type, i) => {
    const x = cap.x + spots[i][0];
    const y = cap.y + spots[i][1];
    if (W.inBounds(st, x, y) && W.terrainAt(st, x, y) !== 'water' && !W.cityAt(st, x, y)) st.units.push({ id: 100 + i, type, x, y, moved: false });
  });
  return st;
}

async function showcaseWorld(host: HTMLElement): Promise<MapView | null> {
  try {
    await new Promise((r) => setTimeout(r, 60));
    const v = await MapView.create(host);
    v.build(showcaseState());
    v.startDrift(Math.max(0.75, Math.min(1.25, window.innerWidth / 1100)));
    requestAnimationFrame(() => host.classList.add('ready'));
    return v;
  } catch {
    return null; // sin WebGL: queda el fondo degradado
  }
}
