// Guía de juego: secciones plegables con índice rápido.
import { richHtml, setRich } from '../../assets/icons';
import { GUIDE } from '../../ui/guide';
import { getLang, t } from '../../i18n';
import { button, h } from '../../ui/dialogs';
import { pop, push } from '../router';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmt = (s: string) => richHtml(esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'));

export function openGuide(focus?: string) {
  const sections = GUIDE[getLang() === 'es' ? 'es' : 'en'];
  const blocks = sections.map((sec, i) => {
    const body = h('div', { class: 'guide-text' });
    // Párrafos y listas («- » al principio)
    let ul: HTMLElement | null = null;
    for (const line of sec.body) {
      if (line.startsWith('- ')) {
        if (!ul) body.append((ul = h('ul', {})));
        const li = h('li', {});
        li.innerHTML = fmt(line.slice(2));
        ul.append(li);
      } else {
        ul = null;
        const p = h('p', {});
        p.innerHTML = fmt(line);
        body.append(p);
      }
    }
    const sum = h('summary', {});
    setRich(sum, `${sec.icon} ${sec.title}`);
    const d = h('details', { class: 'guide-sec', id: `guide-${sec.id}` }, sum, body) as HTMLDetailsElement;
    d.open = focus ? sec.id === focus : i === 0;
    return d;
  });
  const index = h(
    'nav',
    { class: 'guide-index' },
    ...sections.map((sec, i) => {
      const b = h('button', { class: 'chip', title: sec.title }, '');
      setRich(b, sec.icon);
      b.addEventListener('click', () => {
        blocks[i].open = true;
        blocks[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return b;
    }),
  );
  const el = h(
    'div',
    { class: 'guide-scene' },
    h('div', { class: 'scene-head' }, button('✕', () => pop(), 'btn icon ghost close-btn'), h('div', { class: 'titles' }, h('h2', {}, `📖 ${t('guide.title')}`))),
    h('div', { class: 'guide-body' }, index, ...blocks),
  );
  push({ el });
}
