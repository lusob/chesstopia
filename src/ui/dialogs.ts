// Diálogos, hojas inferiores y avisos (toasts).
import { sfx } from './sounds';
import { t } from '../i18n';
import { richNodes } from '../assets/icons';

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | boolean | ((e: Event) => void)> = {},
  ...children: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (k === 'class') el.className = String(v);
    else if (k === 'html') el.innerHTML = String(v);
    else if (typeof v === 'boolean') {
      if (v) el.setAttribute(k, '');
    } else el.setAttribute(k, v);
  }
  // Los emojis de los textos se convierten en iconos SVG propios
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(...(typeof c === 'string' ? richNodes(c) : [c]));
  return el;
}

export function button(label: string, onClick: () => void, cls = 'btn', disabled = false): HTMLButtonElement {
  const b = h('button', { class: cls }, label);
  b.disabled = disabled;
  b.addEventListener('click', () => {
    sfx('click');
    onClick();
  });
  return b;
}

export function toast(msg: string, ms = 2200) {
  let box = document.getElementById('toasts');
  if (!box) {
    box = h('div', { id: 'toasts' });
    document.body.append(box);
  }
  const t = h('div', { class: 'toast' }, msg);
  box.append(t);
  setTimeout(() => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 300);
  }, ms);
}

let current: HTMLElement | null = null;

/** Modal centrado. Devuelve una función para cerrarlo. */
export function modal(content: HTMLElement, opts: { onClose?: () => void; dismissable?: boolean; cls?: string } = {}): () => void {
  closeModal();
  const back = h('div', { class: 'modal-back' });
  const box = h('div', { class: `modal ${opts.cls ?? ''}` }, content);
  back.append(box);
  if (opts.dismissable !== false)
    back.addEventListener('pointerdown', (e) => {
      if (e.target === back) close();
    });
  document.body.append(back);
  current = back;
  const close = () => {
    if (!back.isConnected) return;
    back.classList.add('out');
    setTimeout(() => back.remove(), 200);
    if (current === back) current = null;
    opts.onClose?.();
  };
  return close;
}

export function closeModal() {
  current?.remove();
  current = null;
}

export function confirmDialog(msg: string): Promise<boolean> {
  return new Promise((res) => {
    let close = () => {};
    const content = h(
      'div',
      { class: 'confirm' },
      h('p', {}, msg),
      h('div', { class: 'row' }, button(t('dlg.cancel'), () => (close(), res(false)), 'btn ghost'), button(t('dlg.yes'), () => (close(), res(true)))),
    );
    close = modal(content, { onClose: () => res(false) });
  });
}

/** Hoja inferior (acciones de una casilla). */
let sheetEl: HTMLElement | null = null;
export function sheet(content: HTMLElement | null, cls = '') {
  sheetEl?.remove();
  sheetEl = null;
  if (!content) return;
  sheetEl = h('div', { class: `sheet ${cls}` }, content);
  document.getElementById('app')!.append(sheetEl);
}
