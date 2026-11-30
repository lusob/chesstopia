// Tienda (con 💎): tableros temáticos, juegos de piezas y celebraciones de victoria.
import { store } from '../../state/store';
import { t } from '../../i18n';
import { button, h, toast } from '../../ui/dialogs';
import { sfx } from '../../ui/sounds';
import { confetti, confettiRain, haptic } from '../../render/fx';
import { pieceDataUrl, type PieceType } from '../../assets/pieces';
import { playCapture, type CaptureStyle } from '../../chess/captureFx';
import { BOARD_THEMES, boardStyle, CAPTURE_STYLES, setCaptureStyle, FX_STYLES, PIECE_SETS, pieceSetId, RARITY_COLOR, setPieceSet, type Rarity } from '../../progression/cosmetics';
import { PLAYER_COLOR_CSS } from '../../progression/rivals';
import { pop, push } from '../router';

type Tab = 'boards' | 'pieces' | 'captures' | 'fx';

interface Item {
  id: string;
  name: string;
  cost: number;
  rarity: Rarity;
  preview: () => HTMLElement;
  owned: boolean;
  inUse: boolean;
  buy: () => void;
  use: () => void;
  extra?: HTMLElement;
}

/** Tablero en miniatura (4×4) con algunas piezas. */
function miniBoard(themeId: string, pieces: [PieceType, 'w' | 'b', number][], setId = pieceSetId()): HTMLElement {
  const prev = pieceSetId();
  setPieceSet(setId);
  const cells: HTMLElement[] = [];
  for (let i = 0; i < 16; i++) cells.push(h('div', { class: `sq ${((i % 4) + Math.floor(i / 4)) % 2 ? 'dark' : 'light'} v${(i * 7) % 3}` }));
  const imgs = pieces.map(([p, c, cell]) => h('img', { src: pieceDataUrl(p, c, c === 'w' ? PLAYER_COLOR_CSS : '#e53e3e'), alt: '', style: `left:${(cell % 4) * 25}%;top:${Math.floor(cell / 4) * 25}%` }));
  setPieceSet(prev);
  return h('div', { class: 'mini-board', style: boardStyle(themeId, 96, 2) }, h('div', { class: 'mb-squares' }, ...cells), ...imgs);
}

/** Vista previa de una celebración: piezas de confeti cayendo con sus colores y formas. */
function fxPreview(id: string): HTMLElement {
  const st = FX_STYLES[id];
  const bits: HTMLElement[] = [];
  for (let i = 0; i < 14; i++) {
    const c = st.colors[i % st.colors.length];
    bits.push(h('i', { class: `bit ${st.shape}`, style: `--c:${c};left:${(i * 37) % 92}%;animation-delay:${(i * 0.23) % 2}s;animation-duration:${1.6 + (i % 4) * 0.35}s` }));
  }
  return h('div', { class: 'fx-preview' }, ...bits, h('span', { class: 'fx-icon' }, st.icon));
}

export function openShop(start: Tab = 'boards') {
  let tab: Tab = start;
  const el = h('div', { class: 'shop-scene' });
  const changed = () => window.dispatchEvent(new Event('ct-cosmetics'));

  const purchase = (cost: number, name: string, card: () => HTMLElement | null, apply: () => void) => {
    if (store.s.gems < cost) {
      sfx('wrong');
      toast(t('shop.noGems'));
      return;
    }
    store.update((s) => {
      s.gems -= cost;
      apply();
    });
    sfx('levelup');
    haptic([30, 30, 60]);
    const r = card()?.getBoundingClientRect();
    if (r) confetti(r.left + r.width / 2, r.top + r.height / 2);
    toast(t('shop.bought', { name }), 2400);
    changed();
    render();
  };

  const items = (): Item[] => {
    const s = store.s;
    if (tab === 'boards')
      return Object.entries(BOARD_THEMES).map(([id, th]) => ({
        id,
        name: t(`board.${id}`),
        cost: th.cost,
        rarity: th.rarity,
        preview: () => miniBoard(id, [['k', 'w', 5], ['n', 'b', 10]]),
        owned: s.ownedBoardThemes.includes(id),
        inUse: s.boardTheme === id,
        buy: () => purchase(th.cost, t(`board.${id}`), () => el.querySelector(`[data-id="${id}"]`), () => (store.s.ownedBoardThemes.push(id), (store.s.boardTheme = id))),
        use: () => (store.update((st) => (st.boardTheme = id)), render()),
      }));
    if (tab === 'pieces')
      return Object.entries(PIECE_SETS).map(([id, ps]) => ({
        id,
        name: t(`pieces.${id}`),
        cost: ps.cost,
        rarity: ps.rarity,
        preview: () => miniBoard(s.boardTheme, [['q', 'w', 4], ['k', 'b', 7], ['n', 'w', 9], ['p', 'b', 14]], id),
        owned: s.ownedPieceSets.includes(id),
        inUse: s.pieceSet === id,
        buy: () =>
          purchase(ps.cost, t(`pieces.${id}`), () => el.querySelector(`[data-id="${id}"]`), () => {
            store.s.ownedPieceSets.push(id);
            store.s.pieceSet = id;
            setPieceSet(id);
          }),
        use: () => (store.update((st) => (st.pieceSet = id)), setPieceSet(id), changed(), render()),
      }));
    if (tab === 'captures')
      return (Object.entries(CAPTURE_STYLES) as [CaptureStyle, (typeof CAPTURE_STYLES)[CaptureStyle]][]).map(([id, cs]) => {
        let board: HTMLElement | null = null;
        const tryIt = () => {
          const img = board?.querySelector<HTMLImageElement>('img.victim');
          if (!img || img.style.visibility === 'hidden') return;
          sfx('capture');
          void playCapture(img, board!, id).then(() => setTimeout(() => (img.style.visibility = ''), 250));
        };
        const b = button('▶', tryIt, 'btn ghost try-btn');
        b.title = b.ariaLabel = t('shop.try');
        return {
          id,
          name: t(`capture.${id}`),
          cost: cs.cost,
          rarity: cs.rarity,
          preview: () => {
            board = miniBoard(s.boardTheme, [['n', 'w', 9], ['q', 'b', 6]]);
            board.querySelectorAll('img')[1]?.classList.add('victim');
            board.addEventListener('click', tryIt);
            return board;
          },
          owned: s.ownedCaptureFx.includes(id),
          inUse: s.captureFx === id,
          buy: () =>
            purchase(cs.cost, t(`capture.${id}`), () => el.querySelector(`[data-id="${id}"]`), () => {
              store.s.ownedCaptureFx.push(id);
              store.s.captureFx = id;
              setCaptureStyle(id);
            }),
          use: () => (store.update((st) => (st.captureFx = id)), setCaptureStyle(id), render()),
          extra: b,
        };
      });
    return Object.entries(FX_STYLES).map(([id, fx]) => ({
      id,
      name: t(`fx.${id}`),
      cost: fx.cost,
      rarity: fx.rarity,
      preview: () => fxPreview(id),
      owned: s.ownedFx.includes(id),
      inUse: s.victoryFx === id,
      buy: () => purchase(fx.cost, t(`fx.${id}`), () => el.querySelector(`[data-id="${id}"]`), () => (store.s.ownedFx.push(id), (store.s.victoryFx = id))),
      use: () => (store.update((st) => (st.victoryFx = id)), render()),
      extra: (() => {
        const b = button('▶', () => confettiRain(1600, 90, fx.shape === 'star' ? 12 : 0, fx), 'btn ghost try-btn');
        b.title = b.ariaLabel = t('shop.try');
        return b;
      })(),
    }));
  };

  const render = () => {
    const s = store.s;
    const tabBtn = (id: Tab, icon: string) => button(`${icon} ${t(`shop.tab.${id}`)}`, () => ((tab = id), render()), `tab ${tab === id ? 'on' : ''}`);
    const grid = h('div', { class: 'shop-grid' });
    for (const it of items()) {
      const action = it.inUse
        ? h('div', { class: 'in-use' }, `✓ ${t('shop.inUse')}`)
        : it.owned
          ? button(t('shop.use'), it.use, 'btn')
          : button(`💎 ${it.cost}`, it.buy, `btn primary buy ${s.gems < it.cost ? 'short' : ''}`);
      grid.append(
        h(
          'div',
          { class: `shop-card ${it.inUse ? 'equipped' : ''} ${it.owned ? 'owned' : ''}`, style: `--rc:${RARITY_COLOR[it.rarity]}`, 'data-id': it.id },
          h('div', { class: 'sc-rarity' }, t(`rarity.${it.rarity}`)),
          h('div', { class: 'sc-preview' }, it.preview()),
          h('div', { class: 'sc-name' }, it.name),
          h('div', { class: 'sc-actions' }, it.extra ?? null, action),
        ),
      );
    }
    el.replaceChildren(
      h(
        'div',
        { class: 'scene-head' },
        button('✕', () => pop(), 'btn icon ghost close-btn'),
        h('div', { class: 'titles' }, h('h2', {}, `🎨 ${t('shop.title')}`), h('p', {}, t('shop.hint'))),
        h('div', { class: 'chip gems' }, '💎 ', h('b', {}, String(s.gems))),
      ),
      h('div', { class: 'shop-tabs' }, tabBtn('boards', '♟'), tabBtn('pieces', '♛'), tabBtn('captures', '💥'), tabBtn('fx', '🎉')),
      grid,
    );
  };
  render();
  push({ el });
}
