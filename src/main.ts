import './style.css';
import { registerSW } from 'virtual:pwa-register';
import { store, newGameState, type GameState } from './state/store';
import { loadGame, saveGame } from './state/save';
import { generateWorld } from './world/mapgen';
import { DEFAULT_SETTINGS, MAP_SIZES, type Settings } from './state/settings';
import { initialReveal, resolvePending } from './world/world';
import { loseCity } from './world/rivals';
import { TRIBES } from './progression/rivals';
import { Game } from './app/game';
import { mountHud } from './ui/hud';
import { openMenu } from './app/scenes/menu';
import { openTechTree } from './app/scenes/tech';
import { openShop } from './app/scenes/shop';
import { popAll } from './app/router';
import { detectLang, savedLang, setLang, t } from './i18n';
import { setSoundEnabled } from './ui/sounds';
import { toast } from './ui/dialogs';
import { setCaptureStyle, setPieceSet } from './progression/cosmetics';

setLang(savedLang() ?? detectLang());
document.querySelector('meta[name=description]')?.setAttribute('content', t('app.tagline'));
document.title = t('app.title');
store.setSaver(saveGame);

const game = new Game();
let started = false;

function startWith(s: GameState) {
  popAll();
  // Lo que se dejó a medias (recarga, cierre) cuenta como derrota
  const penalty = resolvePending(s);
  store.set(s);
  setSoundEnabled(s.sound);
  setPieceSet(s.pieceSet);
  setCaptureStyle(s.captureFx);
  game.load();
  started = true;
  if (penalty) toast(t(penalty.key, { unit: penalty.unit ? t(`unit.${penalty.unit}`) : '' }), 5000);
  // Defensa abandonada a medias: la ciudad se pierde
  if (s.threat?.started) {
    const tribe = s.threat.tribe;
    store.update((st) => {
      const c = loseCity(st);
      if (c) toast(t('raid.abandoned', { tribe: t(TRIBES[tribe].key), name: c.name ?? '' }), 5000);
    });
    game.refresh();
  }
}

function newGame(seed?: number, settings: Settings = DEFAULT_SETTINGS) {
  const sd = seed ?? Math.floor(Math.random() * 2 ** 31);
  const m = MAP_SIZES[settings.mapSize];
  const s = newGameState(generateWorld(sd, m.size, m.island), settings);
  initialReveal(s);
  startWith(s);
}

const menu = () =>
  openMenu({
    newGame: (st) => newGame(undefined, st),
    continueGame: () => {
      if (!started && store.state) startWith(store.state);
    },
    loadState: (s) => startWith(s),
    daily: () => game.daily(),
    infinite: () => game.infinite(),
  });

async function boot() {
  await game.init(document.getElementById('map-root')!);
  const hud = mountHud(document.getElementById('hud')!, {
    onTech: () => openTechTree(),
    onEndTurn: () => void game.endTurn(),
    onMenu: () => menu(),
    onDaily: () => game.daily(),
    onShop: () => openShop(),
    onRecenter: () => void game.recenter(),
  });
  game.view.onLostChange = (lost) => hud.setLost(lost);
  const saved = loadGame();
  if (saved) store.state = saved;
  // Semilla fija por URL (?seed=123) para pruebas reproducibles
  const seed = new URLSearchParams(location.search).get('seed');
  if (seed) {
    newGame(Number(seed));
    return;
  }
  if (saved) startWith(saved);
  menu();
}

void boot();

registerSW({
  immediate: true,
  onOfflineReady: () => toast(t('menu.offline')),
  // La versión nueva se activa sola la próxima vez que se abra la app
  onNeedRefresh: () => toast(t('menu.updateReady'), 4000),
});
