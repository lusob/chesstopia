// Router de escenas. El mapa vive siempre debajo; el resto de escenas se montan encima.
import { sheet } from '../ui/dialogs';
export interface Scene {
  el: HTMLElement;
  destroy?: () => void;
}

const stack: Scene[] = [];
const listeners: ((depth: number) => void)[] = [];
/** Avisa cuando cambia el número de escenas (el mapa se pausa mientras está tapado). */
export const onDepthChange = (fn: (depth: number) => void) => listeners.push(fn);
const notify = () => listeners.forEach((l) => l(stack.length));

export function sceneRoot(): HTMLElement {
  return document.getElementById('scene-root')!;
}

/** Muestra una escena encima de todo (reemplaza la escena superior si `replace`). */
export function push(scene: Scene, replace = false) {
  sheet(null); // la hoja de la casilla no debe quedar encima de otra escena
  if (replace) pop();
  scene.el.classList.add('scene');
  sceneRoot().append(scene.el);
  stack.push(scene);
  document.body.classList.toggle('has-scene', stack.length > 0);
  notify();
  scene.el.animate([{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
}

export function pop() {
  const s = stack.pop();
  if (!s) return;
  s.destroy?.();
  s.el.remove();
  document.body.classList.toggle('has-scene', stack.length > 0);
  notify();
}

export function popAll() {
  while (stack.length) pop();
}

export const depth = () => stack.length;
