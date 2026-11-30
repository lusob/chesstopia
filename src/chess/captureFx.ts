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

/** Parte la pieza en triángulos que salen despedidos y caen con gravedad. */
function shards(img: HTMLImageElement, layer: HTMLElement, force: number, ms: number) {
  const r = img.getBoundingClientRect();
  const L = layer.getBoundingClientRect();
  const cuts: string[] = [];
  // 8 trozos radiales alrededor de un centro algo desplazado
  const cx = rand(42, 58);
  const cy = rand(45, 60);
  const ring = [
    [0, 0],
    [50, 0],
    [100, 0],
    [100, 50],
    [100, 100],
    [50, 100],
    [0, 100],
    [0, 50],
  ].map(([x, y]) => [x + rand(-8, 8), y + rand(-8, 8)]);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    cuts.push(`polygon(${cx}% ${cy}%, ${a[0]}% ${a[1]}%, ${b[0]}% ${b[1]}%)`);
  }
  cuts.forEach((clip, i) => {
    const el = document.createElement('div');
    el.className = 'cap-fx';
    Object.assign(el.style, { left: `${r.left - L.left}px`, top: `${r.top - L.top}px`, width: `${r.width}px`, height: `${r.height}px`, clipPath: clip });
    const copy = document.createElement('img');
    copy.src = img.src;
    copy.alt = '';
    el.append(copy);
    layer.append(el);
    const ang = ((i + 0.5) / cuts.length) * Math.PI * 2;
    const vx = Math.cos(ang) * force * rand(0.6, 1.2);
    const vy = Math.sin(ang) * force * rand(0.6, 1.1) - force * 0.9;
    const g = force * 2.4;
    const rot = rand(-260, 260);
    const frames: Keyframe[] = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      frames.push({ transform: `translate(${vx * t}px, ${vy * t + g * t * t}px) rotate(${rot * t}deg)`, opacity: t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3 });
    }
    el.animate(frames, { duration: ms * rand(0.85, 1.1), easing: 'linear' }).onfinish = () => el.remove();
  });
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
    case 'shatter':
      shards(img, layer, size * 0.9, 850);
      particles(layer, x, y, 10, ['#ffffff', '#d5dde7', '#a3b0bf'], { dist: size * 0.9, size: size * 0.07, ms: 600 });
      return done(900);
    case 'explode': {
      const flash = document.createElement('div');
      flash.className = 'cap-boom';
      Object.assign(flash.style, { left: `${x - size}px`, top: `${y - size}px`, width: `${size * 2}px`, height: `${size * 2}px` });
      layer.append(flash);
      flash.animate([{ transform: 'scale(.1)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 500, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => flash.remove();
      shards(img, layer, size * 1.6, 800);
      particles(layer, x, y, 22, ['#ffd166', '#ff7a1a', '#ff3d3d', '#ffffff'], { dist: size * 1.8, size: size * 0.09, ms: 700 });
      layer.animate(
        [0, 1, 2, 3, 4, 5].map((i) => ({ transform: `translate(${i === 5 ? 0 : rand(-4, 4)}px, ${i === 5 ? 0 : rand(-4, 4)}px)` })),
        { duration: 300 },
      );
      return done(850);
    }
    case 'stardust': {
      const { el } = ghost(img, layer);
      el.animate(
        [
          { transform: 'translateY(0) scale(1)', opacity: 1, filter: 'brightness(1) blur(0)' },
          { transform: `translateY(${-size * 0.3}px) scale(.85)`, opacity: 0.8, filter: 'brightness(1.8) blur(1px)', offset: 0.4 },
          { transform: `translateY(${-size * 0.6}px) scale(.4)`, opacity: 0, filter: 'brightness(2.5) blur(3px)' },
        ],
        { duration: 900, easing: 'ease-in' },
      ).onfinish = () => el.remove();
      particles(layer, x, y - size * 0.1, 22, ['#ffd54a', '#f6ad55', '#9f7aea', '#4299e1', '#ffffff'], { dist: size * 1.1, size: size * 0.2, ms: 1200, up: size * 0.8, star: true });
      return done(1000);
    }
    default: {
      const { el } = ghost(img, layer);
      el.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.5) translateY(20%)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = () => el.remove();
      particles(layer, x, y + size * 0.2, 6, ['rgba(255,255,255,.8)'], { dist: size * 0.5, size: size * 0.18, ms: 450 });
      return done(300);
    }
  }
}
