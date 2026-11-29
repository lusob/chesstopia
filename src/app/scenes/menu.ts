// Menú principal.
import { store } from '../../state/store';
import { deleteSave, exportSave, importSave } from '../../state/save';
import { t } from '../../i18n';
import { button, confirmDialog, h, toast } from '../../ui/dialogs';
import { setSoundEnabled } from '../../ui/sounds';
import { pop, push } from '../router';
import { openStats } from './stats';

export interface MenuActions {
  newGame: () => void;
  continueGame: () => void;
  loadState: (s: import('../../state/store').GameState) => void;
  daily: () => void;
  infinite: () => void;
}

export function openMenu(a: MenuActions) {
  const has = !!store.state;
  const file = h('input', { type: 'file', accept: 'application/json', style: 'display:none' }) as HTMLInputElement;
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      const s = await importSave(f);
      pop();
      a.loadState(s);
      toast(t('menu.importOk'));
    } catch {
      toast(t('menu.importBad'));
    }
  });
  const soundBtn = button('', () => {
    if (!store.state) return;
    store.update((s) => (s.sound = !s.sound));
    setSoundEnabled(store.s.sound);
    soundLabel();
  }, 'btn ghost');
  const soundLabel = () => (soundBtn.textContent = `${store.state?.sound === false ? '🔇' : '🔊'} ${t('menu.sound')}`);
  soundLabel();

  const el = h(
    'div',
    { class: 'menu-scene' },
    h(
      'div',
      { class: 'menu-card' },
      h('div', { class: 'logo', html: `<img src="${import.meta.env.BASE_URL}icon.svg" alt="" width="96" height="96">` }),
      h('h1', {}, t('app.title')),
      h('p', { class: 'tagline' }, t('app.tagline')),
      has ? button(`▶ ${t('menu.continue')}`, () => (pop(), a.continueGame()), 'btn primary big continue-game') : null,
      button(`✨ ${t('menu.new')}`, async () => {
        if (has && !(await confirmDialog(t('menu.newConfirm')))) return;
        deleteSave();
        pop();
        a.newGame();
      }, has ? 'btn big new-game' : 'btn primary big new-game'),
      has ? button(`🔥 ${t('menu.daily')}`, () => (pop(), a.continueGame(), a.daily()), 'btn') : null,
      has && store.s.campaignWon ? button(`♾ ${t('menu.infinite')}`, () => (pop(), a.continueGame(), a.infinite()), 'btn') : null,
      h(
        'div',
        { class: 'row wrap' },
        has ? button(`📊 ${t('menu.stats')}`, () => openStats(), 'btn ghost') : null,
        has ? button(`💾 ${t('menu.export')}`, () => exportSave(store.s), 'btn ghost') : null,
        button(`📂 ${t('menu.import')}`, () => file.click(), 'btn ghost'),
        has ? soundBtn : null,
      ),
      file,
    ),
  );
  push({ el });
}
