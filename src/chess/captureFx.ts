// Animaciones de captura: la pieza comida se desvanece, sale volando, se hace pedazos, explota
// o se deshace en polvo de estrellas. Funciona sobre cualquier capa posicionada (tablero o miniatura).

export type CaptureStyle = 'fade' | 'launch' | 'shatter' | 'explode' | 'stardust';

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Copia de la pieza colocada en la capa, en la misma posición y tamaño que el original. */
function ghost(img: HTMLImageElement, layer: HTMLElement): { el: HTMLDivElement; w: number; h: number } {
  const r = img.getBoundingClientRect();
  const L = layer.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'cap-fx';
  Object.assign(el.style, { left: `${r.left - L.left}px`, top: `${r.top - L.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const copy = document.createElement('img');
  copy.src = img.src;
  copy.alt = '';
  el.append(copy);
  layer.append(el);
  return { el, w: r.width, h: r.height };
}

function particles(layer: HTMLElement, x: number, y: number, n: number, colors: string[], opts: { dist: number; size: number; ms: number; up?: number; star?: boolean }) {
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = `cap-dot ${opts.star ? 'star' : ''}`;
    const s = rand(opts.size * 0.6, opts.size * 1.3);
    Object.assign(p.style, { left: `${x - s / 2}px`, top: `${y - s / 2}px`, width: `${s}px`, height: `${s}px`, background: colors[i % colors.length] });
    layer.append(p);
    const a = rand(0, Math.PI * 2);
    const d = rand(opts.dist * 0.4, opts.dist);
    const dx = Math.cos(a) * d;
    const dy = Math.sin(a) * d - (opts.up ?? 0);
    p.animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(.3)`, opacity: 0 },
      ],
      { duration: rand(opts.ms * 0.7, opts.ms), easing: 'cubic-bezier(.15,.7,.3,1)' },
    ).onfinish = () => p.remove();
  }
}

/** Copia recortada de la pieza (clip-path) colocada sobre el original. */
let frozen: { r: DOMRect; L: DOMRect } | null = null;
function piece(img: HTMLImageElement, layer: HTMLElement, clip: string, extra = ''): HTMLDivElement {
  const r = frozen?.r ?? img.getBoundingClientRect();
  const L = frozen?.L ?? layer.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `cap-fx ${extra}`;
  Object.assign(el.style, { left: `${r.left - L.left}px`, top: `${r.top - L.top}px`, width: `${r.width}px`, height: `${r.height}px`, clipPath: clip });
  const copy = document.createElement('img');
  copy.src = img.src;
  copy.alt = '';
  el.append(copy);
  layer.append(el);
  return el;
}

/** Trozos radiales irregulares alrededor de un centro desplazado. */
function radialCuts(n: number): string[] {
  const cx = rand(40, 60);
  const cy = rand(42, 62);
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(-0.25, 0.25);
    pts.push([50 + Math.cos(a) * 75, 50 + Math.sin(a) * 75]);
  }
  return pts.map((a, i) => {
    const b = pts[(i + 1) % n];
    return `polygon(${cx}% ${cy}%, ${a[0]}% ${a[1]}%, ${b[0]}% ${b[1]}%)`;
  });
}

/** Rejilla de trozos irregulares (para que la pieza se desmorone como piedra o cristal). */
function gridCuts(cols: number, rows: number): { clip: string; cx: number; cy: number }[] {
  const jx = Array.from({ length: (cols + 1) * (rows + 1) }, (_, i) => {
    const gx = i % (cols + 1);
    const gy = Math.floor(i / (cols + 1));
    const edgeX = gx === 0 || gx === cols;
    const edgeY = gy === 0 || gy === rows;
    return [(gx / cols) * 100 + (edgeX ? 0 : rand(-9, 9)), (gy / rows) * 100 + (edgeY ? 0 : rand(-9, 9))];
  });
  const at = (x: number, y: number) => jx[y * (cols + 1) + x];
  const out: { clip: string; cx: number; cy: number }[] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const q = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)];
      out.push({ clip: `polygon(${q.map((p) => `${p[0]}% ${p[1]}%`).join(',')})`, cx: (x + 0.5) / cols, cy: (y + 0.5) / rows });
    }
  return out;
}

/**
 * Anima la captura de `img` dentro de `layer` (posicionada). El original se oculta enseguida;
 * devuelve una promesa que acaba con la animación.
 */
export function playCapture(img: HTMLImageElement, layer: HTMLElement, style: CaptureStyle): Promise<void> {
  const r = img.getBoundingClientRect();
  const L = layer.getBoundingClientRect();
  const x = r.left - L.left + r.width / 2;
  const y = r.top - L.top + r.height * 0.6;
  const size = r.width;
  const pin = { r, L };
  const withPin = <T,>(f: () => T): T => {
    frozen = pin;
    try {
      return f();
    } finally {
      frozen = null;
    }
  };
  img.style.visibility = 'hidden';
  const done = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));
  switch (style) {
    case 'launch': {
      // ¡Fuera del tablero! Sale volando girando, con un "¡pum!" donde estaba
      const { el } = ghost(img, layer);
      const dir = Math.random() < 0.5 ? -1 : 1;
      const frames: Keyframe[] = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        frames.push({ transform: `translate(${dir * size * 3.2 * t}px, ${-size * 3.4 * t + size * 4.2 * t * t}px) rotate(${dir * 720 * t}deg) scale(${1 + 0.35 * Math.sin(t * Math.PI)})`, opacity: t < 0.8 ? 1 : (1 - t) / 0.2 });
      }
      el.animate(frames, { duration: 900, easing: 'linear' }).onfinish = () => el.remove();
      const pow = document.createElement('div');
      pow.className = 'cap-pow';
      Object.assign(pow.style, { left: `${x - size * 0.45}px`, top: `${y - size * 0.6}px`, width: `${size * 0.9}px`, height: `${size * 0.9}px` });
      layer.append(pow);
      pow.animate([{ transform: 'scale(.2) rotate(0)', opacity: 1 }, { transform: 'scale(1.2) rotate(30deg)', opacity: 0 }], { duration: 450, easing: 'ease-out' }).onfinish = () => pow.remove();
      return done(900);
    }
    case 'shatter': {
      // Se agrieta, tiembla… y se desmorona hacia abajo en pedazos, con polvo al caer
      const crack = ghost(img, layer).el;
      crack.classList.add('cap-crack');
      crack.animate(
        [0, 1, 2, 3, 4, 5, 6].map((i) => ({ transform: `translate(${i === 6 ? 0 : rand(-2, 2)}px, 0) rotate(${i === 6 ? 0 : rand(-3, 3)}deg)` })),
        { duration: 320, easing: 'steps(7)' },
      ).onfinish = () => withPin(() => {
        crack.remove();
        for (const g of gridCuts(3, 4)) {
          const el = piece(img, layer, g.clip);
          const vx = (g.cx - 0.5) * size * rand(0.5, 1.1);
          const fall = size * rand(1.4, 2.2);
          const rot = rand(-120, 120);
          const delay = (1 - g.cy) * 90 + rand(0, 60); // los de abajo caen primero
          const frames: Keyframe[] = [];
          for (let k = 0; k <= 10; k++) {
            const t = k / 10;
            frames.push({ transform: `translate(${vx * t}px, ${fall * t * t}px) rotate(${rot * t}deg)`, opacity: t < 0.65 ? 1 : 1 - (t - 0.65) / 0.35 });
          }
          el.animate(frames, { duration: 700, delay, easing: 'linear', fill: 'backwards' }).onfinish = () => el.remove();
        }
        const dust = ['rgba(210,200,185,.85)', 'rgba(170,160,150,.8)'];
        setTimeout(() => particles(layer, x, r.top - L.top + r.height * 0.95, 10, dust, { dist: size * 0.7, size: size * 0.22, ms: 650, up: size * 0.15 }), 260);
      });
      return done(1150);
    }
    case 'explode': {
      // Se hincha al rojo vivo y ¡BUM!: fogonazo, onda expansiva, fuego, humo y metralla lejos
      const { el } = ghost(img, layer);
      el.animate(
        [
          { transform: 'scale(1)', filter: 'brightness(1) saturate(1)' },
          { transform: 'scale(1.25, 1.18)', filter: 'brightness(1.6) saturate(2) sepia(.6) hue-rotate(-20deg)' },
        ],
        { duration: 260, easing: 'ease-in', fill: 'forwards' },
      ).onfinish = () => withPin(() => {
        el.remove();
        const flash = document.createElement('div');
        flash.className = 'cap-boom';
        Object.assign(flash.style, { left: `${x - size * 1.3}px`, top: `${y - size * 1.3}px`, width: `${size * 2.6}px`, height: `${size * 2.6}px` });
        layer.append(flash);
        flash.animate([{ transform: 'scale(.15)', opacity: 1 }, { transform: 'scale(.85)', opacity: 1, offset: 0.35 }, { transform: 'scale(1)', opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => flash.remove();
        const ring = document.createElement('div');
        ring.className = 'cap-ring';
        Object.assign(ring.style, { left: `${x - size * 1.6}px`, top: `${y - size * 1.6}px`, width: `${size * 3.2}px`, height: `${size * 3.2}px` });
        layer.append(ring);
        ring.animate([{ transform: 'scale(.15)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 500, easing: 'ease-out' }).onfinish = () => ring.remove();
        radialCuts(7).forEach((clip, i) => {
          const sh = piece(img, layer, clip, 'cap-hot');
          const ang = ((i + 0.5) / 7) * Math.PI * 2;
          const d = size * rand(2.2, 3.2);
          sh.animate(
            [
              { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 },
              { transform: `translate(${Math.cos(ang) * d}px, ${Math.sin(ang) * d}px) rotate(${rand(-540, 540)}deg) scale(.5)`, opacity: 0 },
            ],
            { duration: rand(450, 650), easing: 'cubic-bezier(.05,.8,.3,1)' },
          ).onfinish = () => sh.remove();
        });
        particles(layer, x, y, 16, ['#fff3b0', '#ffd166', '#ff9a1a'], { dist: size * 0.9, size: size * 0.35, ms: 420 });
        particles(layer, x, y, 24, ['#fff3b0', '#ffd166', '#ff7a1a', '#ff3d3d'], { dist: size * 2.2, size: size * 0.11, ms: 650 });
        setTimeout(() => particles(layer, x, y - size * 0.2, 6, ['rgba(90,80,80,.35)', 'rgba(140,130,130,.3)'], { dist: size * 0.6, size: size * 0.55, ms: 1000, up: size * 0.9 }), 260);
        const scorch = document.createElement('div');
        scorch.className = 'cap-scorch';
        Object.assign(scorch.style, { left: `${x - size * 0.5}px`, top: `${y - size * 0.25}px`, width: `${size}px`, height: `${size * 0.55}px` });
        layer.append(scorch);
        scorch.animate([{ opacity: 0.75 }, { opacity: 0.75, offset: 0.5 }, { opacity: 0 }], { duration: 1300 }).onfinish = () => scorch.remove();
        layer.animate(
          [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ transform: `translate(${i === 7 ? 0 : rand(-7, 7) * (1 - i / 8)}px, ${i === 7 ? 0 : rand(-7, 7) * (1 - i / 8)}px)` })),
          { duration: 380 },
        );
      });
      return done(1200);
    }
    case 'stardust': {
      // Hechizo: la pieza se vuelve dorada y se deshace en tiras de arriba abajo que el viento
      // se lleva en espiral, dejando purpurina y estrellas
      const strips = 9;
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (let i = 0; i < strips; i++) {
        const top = (i / strips) * 100;
        const bot = 100 - ((i + 1) / strips) * 100;
        const el = piece(img, layer, `inset(${top}% 0 ${Math.max(0, bot - 0.5)}% 0)`, 'cap-gold');
        const delay = 150 + i * 70;
        const dx = dir * size * rand(0.9, 1.6);
        const dy = -size * rand(0.5, 1.1);
        el.animate(
          [
            { transform: 'translate(0,0)', opacity: 1, filter: 'blur(0)' },
            { transform: `translate(${dx * 0.3}px, ${dy * 0.15}px) skewX(${dir * -15}deg)`, opacity: 0.85, filter: 'blur(.5px)', offset: 0.35 },
            { transform: `translate(${dx}px, ${dy}px) skewX(${dir * -35}deg) scaleY(.3)`, opacity: 0, filter: 'blur(3px)' },
          ],
          { duration: 750, delay, easing: 'ease-in', fill: 'backwards' },
        ).onfinish = () => el.remove();
        setTimeout(() => {
          const sy = r.top - L.top + (r.height * (i + 0.5)) / strips;
          for (let k = 0; k < 4; k++) {
            const p = document.createElement('i');
            p.className = `cap-dot ${k % 2 ? 'star' : 'glint'}`;
            const sz = size * rand(0.06, k % 2 ? 0.2 : 0.08);
            const sx = r.left - L.left + r.width * rand(0.25, 0.75);
            Object.assign(p.style, { left: `${sx}px`, top: `${sy}px`, width: `${sz}px`, height: `${sz}px`, background: ['#ffe27a', '#ffffff', '#f6ad55', '#c9a0ff'][k] });
            layer.append(p);
            const ex = dir * size * rand(0.8, 2);
            const ey = -size * rand(0.4, 1.4);
            p.animate(
              [
                { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 },
                { transform: `translate(${ex * 0.5}px, ${ey * 0.2 + size * 0.1}px) rotate(${dir * 180}deg) scale(1.3)`, opacity: 1, offset: 0.4 },
                { transform: `translate(${ex}px, ${ey}px) rotate(${dir * 360}deg) scale(.2)`, opacity: 0 },
              ],
              { duration: rand(900, 1300), easing: 'ease-out' },
            ).onfinish = () => p.remove();
          }
        }, delay);
      }
      img.style.visibility = 'hidden';
      return done(1500);
    }
    default: {
      // Discreta: la pieza se hunde en la casilla y se apaga
      const { el } = ghost(img, layer);
      el.animate(
        [
          { transform: 'translateY(0) scale(1)', opacity: 1, filter: 'grayscale(0)' },
          { transform: 'translateY(18%) scale(.85, .6)', opacity: 0, filter: 'grayscale(1)' },
        ],
        { duration: 320, easing: 'ease-in' },
      ).onfinish = () => el.remove();
      return done(340);
    }
  }
}
