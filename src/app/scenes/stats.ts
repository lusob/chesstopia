// Panel de padres (estadísticas por tema, rating, logros) y tienda de tableros.
import { TECHS } from '../../progression/techTree';
import { TRIBES } from '../../progression/rivals';
import { BOARD_THEMES } from '../../chess/board';
import { store } from '../../state/store';
import { ACHIEVEMENTS, playerCities } from '../../world/world';
import { t } from '../../i18n';
import { button, h, modal, toast } from '../../ui/dialogs';
import { pop, push } from '../router';

export function openStats() {
  const s = store.s;
  const rows = TECHS.map((tech) => {
    const st = s.stats[tech.id] ?? { solved: 0, failed: 0, hinted: 0 };
    const tot = st.solved + st.failed;
    const acc = tot ? Math.round((st.solved / tot) * 100) : 0;
    return h(
      'tr',
      { class: s.techs.includes(tech.id) ? '' : 'muted' },
      h('td', {}, `${tech.icon} ${t(`theme.${tech.id}`)}`),
      h('td', {}, String(st.solved)),
      h('td', {}, String(st.failed)),
      h('td', {}, String(st.hinted)),
      h('td', {}, tot ? h('span', { class: 'bar', style: `--p:${acc}%` }, `${acc}%`) : '–'),
    );
  });
  const hist = s.ratingHistory;
  const min = Math.min(...hist) - 20;
  const max = Math.max(...hist) + 20;
  const pts = hist.map((r, i) => `${(i / Math.max(1, hist.length - 1)) * 300},${100 - ((r - min) / (max - min)) * 100}`).join(' ');
  const el = h(
    'div',
    { class: 'stats-scene' },
    h('div', { class: 'scene-head' }, button('✕', () => pop(), 'btn icon ghost close-btn'), h('div', { class: 'titles' }, h('h2', {}, t('stats.title')))),
    h(
      'div',
      { class: 'stats-body' },
      h(
        'div',
        { class: 'cards' },
        h('div', { class: 'card' }, h('b', {}, t('stats.rating', { r: s.rating.r }))),
        h('div', { class: 'card' }, t('stats.turns', { n: s.turn })),
        h('div', { class: 'card' }, t('stats.cities', { n: playerCities(s).length })),
        h('div', { class: 'card' }, t('stats.capitals', { n: s.battlesWon.length, total: TRIBES.length })),
        h('div', { class: 'card' }, t('daily.streak', { n: s.daily.streak })),
      ),
      h('h3', {}, t('stats.history')),
      h('div', { class: 'spark', html: `<svg viewBox="0 0 300 100" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="#f6e05e" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><span>${min + 20}–${max - 20}</span>` }),
      h(
        'table',
        { class: 'stats-table' },
        h('thead', {}, h('tr', {}, ...[t('stats.theme'), t('stats.solved'), t('stats.failed'), t('stats.hinted'), t('stats.accuracy')].map((x) => h('th', {}, x)))),
        h('tbody', {}, ...rows),
      ),
      h('h3', {}, t('stats.achievements')),
      h('div', { class: 'achievements' }, ...ACHIEVEMENTS.map((a) => h('span', { class: `ach ${s.achievements.includes(a) ? 'got' : ''}` }, `🏆 ${t(`ach.${a}`)}`))),
    ),
  );
  push({ el });
}

export function openShop() {
  let close = () => {};
  const render = () => {
    const s = store.s;
    const list = h('div', { class: 'shop-list' });
    for (const [id, th] of Object.entries(BOARD_THEMES)) {
      const owned = s.ownedBoardThemes.includes(id);
      list.append(
        h(
          'div',
          { class: 'shop-item' },
          h('div', { class: 'swatch', style: `background: conic-gradient(${th.light} 0 25%, ${th.dark} 0 50%, ${th.light} 0 75%, ${th.dark} 0)` }),
          h('span', {}, t(`board.${id}`)),
          s.boardTheme === id
            ? h('span', { class: 'muted' }, t('shop.inUse'))
            : owned
              ? button(t('shop.use'), () => (store.update((st) => (st.boardTheme = id)), refresh()))
              : button(t('shop.buy', { cost: th.cost }), () => {
                  if (store.s.gems < th.cost) return toast('💎 ' + t('why.noStars').replace('★', '💎'));
                  store.update((st) => {
                    st.gems -= th.cost;
                    st.ownedBoardThemes.push(id);
                    st.boardTheme = id;
                  });
                  refresh();
                }, 'btn', s.gems < th.cost),
        ),
      );
    }
    return h('div', { class: 'shop' }, h('h2', {}, `🎨 ${t('shop.title')}`), h('p', { class: 'muted' }, `💎 ${s.gems}`), list);
  };
  const refresh = () => {
    close();
    close = modal(render());
  };
  close = modal(render());
}
