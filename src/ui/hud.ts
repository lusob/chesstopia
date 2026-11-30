// HUD estilo Polytopia: barra superior oscura con estadísticas y botones redondos abajo.
import { richHtml } from '../assets/icons';
import { store, type GameState } from '../state/store';
import { income } from '../world/world';
import { t } from '../i18n';
import { h } from './dialogs';
import { sfx } from './sounds';

export interface HudActions {
  onTech: () => void;
  onEndTurn: () => void;
  onMenu: () => void;
  onDaily: () => void;
  onShop: () => void;
  onRecenter: () => void;
}

function roundBtn(icon: string, label: string, onClick: () => void, cls = ''): HTMLButtonElement {
  const b = h('button', { class: `round-btn ${cls}` }, h('span', { class: 'disc' }, icon), h('span', { class: 'lbl' }, label));
  b.addEventListener('click', () => {
    sfx('click');
    onClick();
  });
  return b;
}

function stat(label: string, id: string) {
  return h('div', { class: 'stat', id }, h('small', {}, label), h('b', {}));
}

export function mountHud(root: HTMLElement, a: HudActions) {
  const turn = stat(t('hud.turnLabel'), 'hud-turn');
  const stars = stat(t('hud.starsLabel'), 'hud-stars');
  const gems = stat('💎', 'hud-gems');
  const rating = stat(t('hud.rating'), 'hud-rating');
  const top = h(
    'div',
    { class: 'hud-top' },
    h('button', { class: 'icon-disc', onclick: () => (sfx('click'), a.onMenu()), 'aria-label': t('hud.menu') }, '☰'),
    h('div', { class: 'stats' }, turn, stars, gems, rating),
    h('div', { class: 'top-right' }, h('button', { class: 'icon-disc daily-btn', onclick: () => (sfx('click'), a.onDaily()), 'aria-label': t('menu.daily') }, '🔥'), h('button', { class: 'icon-disc', onclick: () => (sfx('click'), a.onShop()), 'aria-label': t('hud.shop') }, '🎨')),
  );
  // Aparece solo cuando el mapa se ha ido de la vista
  const recenter = roundBtn('🎯', t('hud.recenter'), a.onRecenter, 'recenter-btn');
  recenter.hidden = true;
  const bottom = h('div', { class: 'hud-bottom' }, roundBtn('🧠', t('hud.tech'), a.onTech, 'tech-btn'), recenter, roundBtn('⏭', t('hud.endTurn'), a.onEndTurn, 'end-turn primary'));
  root.append(top, bottom);
  const render = (s: GameState) => {
    turn.querySelector('b')!.textContent = String(s.turn);
    stars.querySelector('b')!.innerHTML = `${richHtml('★')} ${s.stars} <em>+${income(s)}</em>`;
    gems.querySelector('b')!.textContent = String(s.gems);
    rating.querySelector('b')!.textContent = String(s.rating.r);
  };
  store.subscribe(render);
  if (store.state) render(store.state);
  return {
    setLost(lost: boolean) {
      recenter.hidden = !lost;
    },
  };
}
