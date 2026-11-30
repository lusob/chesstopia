// Pantalla de victoria por niveles (estilo Duolingo): cuanto más fuerte el rival, más espectáculo.
import { t } from '../i18n';
import { button, h } from './dialogs';
import { sfx } from './sounds';
import { confettiRain, fireworks, flash, haptic, shake } from '../render/fx';
import { wait } from '../render/tween';
import { store } from '../state/store';
import { DEFAULT_FX, FX_STYLES } from '../progression/cosmetics';

export interface CelebrateOpts {
  tier: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  bossIcon: string;
  tribeColor: string;
  elo: number;
  stars: number;
  gems: number;
}

const TROPHY = ['', '🏅', '🏆', '🏆', '👑'];

/** Anima un número de 0 a `to` con "tic" de sonido. */
async function countUp(el: HTMLElement, to: number, prefix: string, ms: number) {
  const steps = Math.min(to, 30);
  for (let i = 1; i <= steps; i++) {
    el.textContent = `${prefix}${Math.round((to * i) / steps)}`;
    if (i % 2 === 0) sfx('tick');
    await wait(ms / steps);
  }
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 300 });
}

export function celebrate(o: CelebrateOpts): Promise<void> {
  return new Promise((resolve) => {
    const tier = o.tier;
    const starsEl = h('b', {}, '+0');
    const gemsEl = h('b', {}, '+0');
    const titleEl = h('h1', { class: 'v-title' }, ...[...o.title].map((ch, i) => h('span', { style: `--i:${i}` }, ch === ' ' ? ' ' : ch)));
    const cont = button(t('puzzle.continue'), () => close(), 'btn primary big continue-btn v-continue');
    cont.style.visibility = 'hidden';
    const el = h(
      'div',
      { class: `victory tier-${tier}`, style: `--tc:${o.tribeColor}` },
      h('div', { class: 'v-rays' }),
      h(
        'div',
        { class: 'v-content' },
        tier === 4 ? h('div', { class: 'v-banner' }, t('victory.epic')) : tier === 3 ? h('div', { class: 'v-banner gold' }, t('victory.great')) : null,
        h('div', { class: 'v-trophy' }, TROPHY[tier]),
        h('div', { class: 'v-boss' }, h('span', { class: 'face' }, o.bossIcon), h('span', { class: 'x' }, '✕')),
        titleEl,
        h('p', { class: 'v-sub' }, o.subtitle),
        h('div', { class: 'v-elo' }, t('victory.elo', { elo: o.elo })),
        h('div', { class: 'v-rewards' }, h('div', { class: 'rw stars' }, h('span', {}, '★'), starsEl), o.gems ? h('div', { class: 'rw gems' }, h('span', {}, '💎'), gemsEl) : null),
        cont,
      ),
    );
    document.body.append(el);

    const close = () => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 300);
      resolve();
    };

    const fx = FX_STYLES[store.state?.victoryFx ?? DEFAULT_FX] ?? FX_STYLES[DEFAULT_FX];
    // Secuencia: redoble → impacto → recompensas
    void (async () => {
      if (tier >= 3) {
        sfx('drum');
        await wait(850);
      }
      el.classList.add('go');
      if (tier >= 4) flash(600);
      if (tier >= 3) shake(el, tier === 4 ? 16 : 9, 600);
      sfx(tier >= 3 ? 'epic' : 'win');
      haptic(tier >= 3 ? [60, 40, 60, 40, 200] : [50, 50, 120]);
      confettiRain(1800 + tier * 900, 60 + tier * 45, tier >= 3 ? tier * 10 : 0, fx);
      if (tier >= 2 || fx.boom) fireworks(1200 + (tier + fx.boom * 2) * 1100);
      await wait(900);
      await countUp(starsEl, o.stars, '+', 500 + tier * 150);
      if (o.gems) await countUp(gemsEl, o.gems, '+', 300);
      if (tier >= 4) {
        await wait(300);
        fireworks(2500);
        confettiRain(2500, 80, 25, fx);
      }
      cont.style.visibility = 'visible';
      cont.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    })();
  });
}
