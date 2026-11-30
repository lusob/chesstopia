// Árbol tecnológico (comprar temas con ★) y lecciones cortas.
import { richHtml } from '../../assets/icons';
import { canResearch, MAX_TIER, TECHS, techById, type ThemeId } from '../../progression/techTree';
import { techCost } from '../../progression/economy';
import { lessonFor } from '../../ui/lessons';
import { store } from '../../state/store';
import { buyTech, playerCities } from '../../world/world';
import { t } from '../../i18n';
import { button, h, modal, toast } from '../../ui/dialogs';
import { sfx } from '../../ui/sounds';
import { confetti } from '../../render/fx';
import { pop, push } from '../router';
import { openPuzzle } from './puzzle';

export function openTechTree() {
  const grid = h('div', { class: 'tech-grid' });
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.classList.add('tech-lines');
  const wrap = h('div', { class: 'tech-wrap' }, grid);
  wrap.prepend(lines as unknown as HTMLElement);
  const el = h(
    'div',
    { class: 'tech-scene' },
    h('div', { class: 'scene-head' }, button('✕', () => pop(), 'btn icon ghost close-btn'), h('div', { class: 'titles' }, h('h2', {}, t('tech.title')), h('p', {}, t('tech.subtitle'))), h('div', { id: 'tech-stars', class: 'chip stars' })),
    wrap,
  );

  const render = () => {
    const s = store.s;
    (el.querySelector('#tech-stars') as HTMLElement).innerHTML = `${richHtml('★')} <b>${s.stars}</b>`;
    grid.innerHTML = '';
    for (let tier = 0; tier <= MAX_TIER; tier++) {
      const col = h('div', { class: 'tech-col' });
      for (const tech of TECHS.filter((x) => x.tier === tier)) {
        const owned = s.techs.includes(tech.id);
        const avail = canResearch(tech.id, s.techs);
        const cost = techCost(tech.id, playerCities(s).length);
        const card = h(
          'button',
          { class: `tech-card ${owned ? 'owned' : avail ? 'avail' : 'locked'} ${avail && s.stars >= cost ? 'affordable' : ''}`, 'data-tech': tech.id },
          h('span', { class: 'tech-icon' }, tech.icon),
          h('span', { class: 'tech-name' }, t(`theme.${tech.id}`)),
          h('span', { class: 'tech-cost' }, owned ? `✓ ${t('tech.owned')}` : avail ? `${cost} ★` : '🔒'),
        );
        card.addEventListener('click', () => detail(tech.id));
        col.append(card);
      }
      grid.append(col);
    }
    requestAnimationFrame(drawLines);
  };

  const drawLines = () => {
    const box = wrap.getBoundingClientRect();
    lines.setAttribute('width', String(wrap.scrollWidth));
    lines.setAttribute('height', String(wrap.scrollHeight));
    lines.innerHTML = '';
    for (const tech of TECHS)
      for (const req of tech.requires) {
        const a = grid.querySelector(`[data-tech="${req}"]`)?.getBoundingClientRect();
        const b = grid.querySelector(`[data-tech="${tech.id}"]`)?.getBoundingClientRect();
        if (!a || !b) continue;
        const x1 = a.right - box.left + wrap.scrollLeft;
        const y1 = a.top + a.height / 2 - box.top + wrap.scrollTop;
        const x2 = b.left - box.left + wrap.scrollLeft;
        const y2 = b.top + b.height / 2 - box.top + wrap.scrollTop;
        const owned = store.s.techs.includes(req);
        lines.insertAdjacentHTML(
          'beforeend',
          `<path d="M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}" fill="none" stroke="${owned ? '#f6e05e' : '#ffffff55'}" stroke-width="4" stroke-linecap="round"/>`,
        );
      }
  };

  const detail = (id: ThemeId) => {
    const s = store.s;
    const tech = techById(id);
    const owned = s.techs.includes(id);
    const avail = canResearch(id, s.techs);
    const cost = techCost(id, playerCities(s).length);
    const lesson = lessonFor(id);
    let close = () => {};
    const box = h(
      'div',
      { class: 'tech-detail' },
      h('div', { class: 'boss-big' }, tech.icon),
      h('h2', {}, t(`theme.${id}`)),
      h('p', {}, lesson.intro),
      tech.requires.length ? h('p', { class: 'muted' }, t('tech.needs', { list: tech.requires.map((r) => t(`theme.${r}`)).join(', ') })) : null,
      h(
        'div',
        { class: 'row' },
        owned
          ? button(`📖 ${t('tech.lesson')}`, () => (close(), openLesson(id)))
          : button(t('tech.buy', { cost }), () => {
              let ok = false;
              store.update((st) => (ok = buyTech(st, id)));
              if (!ok) return toast(t('why.noStars'));
              close();
              sfx('levelup');
              const r = grid.querySelector(`[data-tech="${id}"]`)?.getBoundingClientRect();
              if (r) confetti(r.left + r.width / 2, r.top + r.height / 2);
              toast(t('tech.learned', { theme: t(`theme.${id}`) }));
              render();
              openLesson(id);
            }, 'btn primary buy-tech', !avail || s.stars < cost),
      ),
    );
    close = modal(box);
  };

  const onResize = () => drawLines();
  window.addEventListener('resize', onResize);
  wrap.addEventListener('scroll', onResize);
  push({ el, destroy: () => window.removeEventListener('resize', onResize) });
  render();
}

export function openLesson(id: ThemeId, onDone?: () => void) {
  const l = lessonFor(id);
  let close = () => {};
  const box = h(
    'div',
    { class: 'lesson' },
    h('div', { class: 'boss-big' }, l.emoji),
    h('h2', {}, t('lesson.title', { theme: t(`theme.${id}`) })),
    h('p', {}, l.intro),
    h('ol', {}, ...l.points.map((p) => h('li', {}, p))),
    h('p', { class: 'tip' }, `💡 ${l.tip}`),
    h(
      'div',
      { class: 'row' },
      button(t('lesson.close'), () => (close(), onDone?.()), 'btn ghost'),
      button(`♟ ${t('lesson.practice')}`, () => {
        close();
        openPuzzle({
          theme: id,
          target: Math.max(600, store.s.rating.r - 400),
          title: t('lesson.title', { theme: t(`theme.${id}`) }),
          subtitle: l.tip,
          practice: true,
          reward: () => '+1 ★',
          onDone: (r) => {
            if (r.solved) store.update((s) => (s.stars += 1));
            onDone?.();
          },
        });
      }, 'btn primary'),
    ),
  );
  close = modal(box);
  store.update((s) => {
    if (!s.lessonsSeen.includes(id)) s.lessonsSeen.push(id);
  });
}
