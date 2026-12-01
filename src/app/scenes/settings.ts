// Ajustes: antes de una partida nueva (todo, incluido el mapa) o durante la partida (nivel de los
// jefes, reloj, crecimiento y ataques).
import { INITIAL_RATING } from '../../chess/rating';
import { BATTLE_RULES } from '../../progression/economy';
import { TRIBES } from '../../progression/rivals';
import { bossElo, CLOCK_FACTOR, clampElo, ELO_MAX, ELO_MIN, ELO_STEP, initialPuzzleRating, normalize, type ClockMode, type MapSize, type Settings } from '../../state/settings';
import { t } from '../../i18n';
import { button, h } from '../../ui/dialogs';
import { sfx } from '../../ui/sounds';
import { pop, push } from '../router';
import { openGuide } from './guide';

const PRESETS = [
  { key: 'beginner', elo: 800 },
  { key: 'club', elo: 1200 },
  { key: 'strong', elo: 1600 },
  { key: 'expert', elo: 2000 },
] as const;

export interface SettingsOpts {
  mode: 'new' | 'game';
  initial: Settings;
  /** Partida nueva: empezar con estos ajustes. Partida en curso: guardarlos. */
  onDone: (s: Settings) => void;
}

export function openSettings(o: SettingsOpts) {
  const cur: Settings = normalize(o.initial);
  const isNew = o.mode === 'new';

  /** Botones segmentados (uno activo). */
  function seg<T extends string>(opts: { v: T; label: string }[], get: () => T, set: (v: T) => void, cls: string) {
    const row = h('div', { class: `seg ${cls}`, role: 'radiogroup' });
    const draw = () => {
      row.innerHTML = '';
      for (const op of opts) {
        const b = h('button', { class: `seg-btn${get() === op.v ? ' on' : ''}`, role: 'radio', 'aria-checked': String(get() === op.v), 'data-v': op.v }, op.label);
        b.addEventListener('click', () => {
          sfx('click');
          set(op.v);
          draw();
          refresh();
        });
        row.append(b);
      }
    };
    draw();
    return row;
  }
  const toggle = (get: () => boolean, set: (v: boolean) => void, cls: string) =>
    seg<'on' | 'off'>(
      [
        { v: 'on', label: t('settings.on') },
        { v: 'off', label: t('settings.off') },
      ],
      () => (get() ? 'on' : 'off'),
      (v) => set(v === 'on'),
      cls,
    );

  // ELO: número grande, deslizador, atajos y cómo quedan los jefes
  const eloNum = h('div', { class: 'elo-num' });
  const slider = h('input', { type: 'range', min: String(ELO_MIN), max: String(ELO_MAX), step: String(ELO_STEP), value: String(cur.elo), class: 'elo-slider', 'aria-label': t('settings.elo') }) as HTMLInputElement;
  slider.addEventListener('input', () => {
    cur.elo = clampElo(Number(slider.value));
    refresh();
  });
  const presets = h('div', { class: 'elo-presets' });
  const drawPresets = () => {
    presets.innerHTML = '';
    for (const p of PRESETS)
      presets.append(
        h(
          'button',
          {
            class: `chip${cur.elo === p.elo ? ' on' : ''}`,
            onclick: () => {
              sfx('click');
              cur.elo = p.elo;
              slider.value = String(p.elo);
              refresh();
            },
          },
          `${t(`settings.preset.${p.key}`)} · ${p.elo}`,
        ),
      );
  };
  const bosses = h('div', { class: 'boss-preview' });
  const puzzleNote = h('p', { class: 'muted small' });
  const clockNote = h('p', { class: 'muted small' });

  function refresh() {
    eloNum.textContent = String(cur.elo);
    drawPresets();
    bosses.innerHTML = '';
    for (const tr of TRIBES)
      bosses.append(h('div', { class: 'boss-chip', style: `--c:${tr.colorCss}`, title: t(tr.key) }, h('span', { class: 'face' }, tr.bossIcon), h('b', {}, String(bossElo(tr.elo, cur)))));
    puzzleNote.textContent = t('settings.puzzles', { r: initialPuzzleRating(cur, INITIAL_RATING.r) });
    const f = CLOCK_FACTOR[cur.clock];
    const tc = (k: 'skirmish' | 'final') => `${BATTLE_RULES[k].minutes * f}+${BATTLE_RULES[k].incSec}`;
    clockNote.textContent = t('settings.clockTimes', { a: tc('skirmish'), b: tc('final') });
  }

  const card = (title: string, ...kids: (Node | null)[]) => h('section', { class: 'set-card' }, h('h3', {}, title), ...kids);

  const body = h(
    'div',
    { class: 'settings-body' },
    card(
      `♟ ${t('settings.elo')}`,
      h('p', { class: 'muted small' }, t('settings.eloHelp')),
      h('div', { class: 'elo-row' }, eloNum, slider),
      presets,
      h('p', { class: 'small bosses-title' }, t('settings.bosses')),
      bosses,
      isNew ? puzzleNote : h('p', { class: 'muted small' }, t('settings.eloLive')),
    ),
    card(
      `⏱ ${t('settings.clock')}`,
      seg<ClockMode>(
        (['normal', 'relaxed'] as const).map((v) => ({ v, label: t(`settings.clock.${v}`) })),
        () => cur.clock,
        (v) => (cur.clock = v),
        'clock-seg',
      ),
      clockNote,
    ),
    card(`📈 ${t('settings.growth')}`, h('p', { class: 'muted small' }, t('settings.growthHelp')), toggle(() => cur.growth, (v) => (cur.growth = v), 'growth-seg')),
    card(`⚔ ${t('settings.raids')}`, h('p', { class: 'muted small' }, t('settings.raidsHelp')), toggle(() => cur.raids, (v) => (cur.raids = v), 'raids-seg')),
    isNew
      ? card(
          `🗺 ${t('settings.map')}`,
          seg<MapSize>(
            (['small', 'normal', 'large'] as const).map((v) => ({ v, label: t(`settings.map.${v}`) })),
            () => cur.mapSize,
            (v) => (cur.mapSize = v),
            'map-seg',
          ),
        )
      : null,
    h('p', { class: 'muted small center' }, isNew ? t('settings.changeLater') : t('settings.mapLocked')),
  );

  const done = button(isNew ? `✨ ${t('settings.start')}` : `✔ ${t('settings.save')}`, () => o.onDone({ ...cur }), 'btn primary big settings-done');
  const el = h(
    'div',
    { class: 'settings-scene' },
    h(
      'div',
      { class: 'scene-head' },
      button('✕', () => pop(), 'btn icon ghost close-btn'),
      h('div', { class: 'titles' }, h('h2', {}, isNew ? t('settings.newTitle') : t('settings.title'))),
      button(`📖 ${t('menu.guide')}`, () => openGuide(), 'btn ghost guide-link'),
    ),
    body,
    h('div', { class: 'settings-foot' }, done),
  );
  refresh();
  push({ el });
}
