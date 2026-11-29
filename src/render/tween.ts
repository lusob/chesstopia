// Tweener mínimo basado en requestAnimationFrame.
export const ease = {
  linear: (t: number) => t,
  outCubic: (t: number) => 1 - (1 - t) ** 3,
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  outBack: (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  },
  outElastic: (t: number) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
};

export function animate(ms: number, step: (t: number) => void, fn: (t: number) => number = ease.outCubic): Promise<void> {
  return new Promise((resolve) => {
    // En segundo plano no hay requestAnimationFrame: terminamos al instante
    if (typeof document !== 'undefined' && document.hidden) {
      step(1);
      resolve();
      return;
    }
    const t0 = performance.now();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      step(1);
      resolve();
    };
    const frame = (now: number) => {
      if (done) return;
      const t = Math.min(1, (now - t0) / ms);
      step(fn(t));
      if (t < 1) requestAnimationFrame(frame);
      else finish();
    };
    requestAnimationFrame(frame);
    // Si el navegador no pinta (pestaña oculta o ventana tapada), no nos quedamos esperando
    setTimeout(finish, ms + 150);
  });
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
