// Nombres de ciudad deterministas (semilla + id), al estilo de las ciudades de Polytopia.
import { mulberry32 } from './mapgen';

const A = ['Al', 'Be', 'Ca', 'Da', 'Fi', 'Go', 'Ja', 'Ka', 'Lu', 'Ma', 'No', 'Pe', 'Ro', 'Sa', 'Ti', 'Va', 'Zo', 'Que', 'Tor', 'Mir'];
const B = ['ca', 'lo', 'ri', 'na', 'te', 'mo', 'ba', 'ga', 'si', 'du', 'pa', 'xi', 'ra', 'ven', 'lan'];
const C = ['', '', 'n', 's', 'r', 'l', 'ta', 'dor', 'polis', 'mar'];

export function cityName(seed: number, id: number): string {
  const r = mulberry32(seed * 7919 + id * 104729);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const n = pick(A) + pick(B) + (r() < 0.5 ? pick(B) : '') + pick(C);
  return n.charAt(0).toUpperCase() + n.slice(1);
}
