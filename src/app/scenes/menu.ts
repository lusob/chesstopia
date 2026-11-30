// Portada / menú principal.
import { setRich } from '../../assets/icons';
import { store } from '../../state/store';
import { deleteSave, exportSave, importSave } from '../../state/save';
import { getLang, setLang, t } from '../../i18n';
import { button, confirmDialog, h, toast } from '../../ui/dialogs';
import { setSoundEnabled, sfx } from '../../ui/sounds';
import { coverSvg } from '../../assets/cover';
import { TRIBES } from '../../progression/rivals';
import { playerCities } from '../../world/world';
import { pop, push } from '../router';
import { openStats } from './stats';

declare const __APP_VERSION__: string;

export interface MenuActions {
  newGame: () => void;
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

  const saveCard = s
    ? h(
        'div',
        { class: 'save-card' },
        h('div', { class: 'save-title' }, t('cover.inProgress')),
        h(
          'div',
          { class: 'save-stats' },
          h('span', {}, h('small', {}, t('hud.turnLabel')), h('b', {}, String(s.turn))),
          h('span', {}, h('small', {}, t('hud.starsLabel')), h('b', {}, `★ ${s.stars}`)),
          h('span', {}, h('small', {}, t('cover.cities')), h('b', {}, String(playerCities(s).length))),
          h('span', {}, h('small', {}, t('hud.rating')), h('b', {}, String(s.rating.r))),
          h('span', {}, h('small', {}, t('cover.capitals')), h('b', {}, `${s.battlesWon.length}/${TRIBES.length}`)),
        ),
        button(`▶  ${t('menu.continue')}`, () => (pop(), a.continueGame()), 'btn primary big continue-game'),
      )
    : null;

  const tribes = h(
    'div',
    { class: 'tribes' },
    h('div', { class: 'tribes-title' }, t('cover.tribes', { n: TRIBES.length })),
    h(
      'div',
      { class: 'tribe-row' },
      ...TRIBES.map((tr) =>
        h('div', { class: 'tribe', style: `--c:${tr.colorCss}`, title: `${t(tr.key)} · ELO ${tr.elo}` }, h('span', { class: 'face' }, tr.bossIcon), h('small', {}, String(tr.elo))),
      ),
    ),
  );

  const features = h(
    'ul',
    { class: 'features' },
    h('li', {}, h('b', {}, '🧩 '), t('cover.f1')),
    h('li', {}, h('b', {}, '🧠 '), t('cover.f2')),
    h('li', {}, h('b', {}, '⚔ '), t('cover.f3')),
  );

  const panel = h(
    'div',
    { class: 'cover-panel' },
    saveCard,
    button(`✨  ${t('menu.new')}`, async () => {
      if (has && !(await confirmDialog(t('menu.newConfirm')))) return;
      deleteSave();
      pop();
      a.newGame();
    }, has ? 'btn big new-game' : 'btn primary big new-game'),
    has
      ? h(
          'div',
          { class: 'row' },
          button(`🔥 ${t('menu.daily')}`, () => (pop(), a.continueGame(), a.daily()), 'btn'),
          store.s.campaignWon ? button(`♾ ${t('menu.infinite')}`, () => (pop(), a.continueGame(), a.infinite()), 'btn') : button(`📊 ${t('menu.stats')}`, () => openStats(), 'btn'),
        )
      : features,
    tribes,
  );

  const el = h(
    'div',
    { class: 'cover' },
    h('div', { class: 'sky' }, h('div', { class: 'sun' }), h('div', { class: 'cloud c1' }), h('div', { class: 'cloud c2' }), h('div', { class: 'cloud c3' })),
    h(
      'div',
      { class: 'cover-top' },
      h('span', { class: 'spacer' }),
      has ? h('button', { class: 'icon-disc', 'aria-label': t('menu.export'), title: t('menu.export'), onclick: () => exportSave(store.s) }, '💾') : null,
      h('button', { class: 'icon-disc', 'aria-label': t('menu.import'), title: t('menu.import'), onclick: () => file.click() }, '📂'),
      has ? soundBtn : null,
      h('button', { class: 'icon-disc lang-btn', 'aria-label': t('menu.lang'), title: t('menu.lang'), onclick: () => (setLang(getLang() === 'es' ? 'en' : 'es', true), location.reload()) }, getLang() === 'es' ? 'EN' : 'ES'),
    ),
    h(
      'div',
      { class: 'cover-main' },
      h('div', { class: 'cover-hero' }, logo, h('p', { class: 'tagline' }, t('app.tagline')), h('div', { class: 'art', html: coverSvg() })),
      panel,
    ),
    h('footer', { class: 'cover-foot' }, t('cover.credits', { v: __APP_VERSION__ })),
    file,
  );
  push({ el });
}
