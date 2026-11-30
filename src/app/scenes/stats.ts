// Panel de padres (estadísticas por tema, rating, logros).
import { TECHS } from '../../progression/techTree';
import { TRIBES } from '../../progression/rivals';
import { store } from '../../state/store';
import { ACHIEVEMENTS, playerCities } from '../../world/world';
import { t } from '../../i18n';
import { button, h } from '../../ui/dialogs';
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
