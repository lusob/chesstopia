// Efectos DOM: ★ volando al contador, fuegos artificiales, confeti y háptica.
import { richHtml } from '../assets/icons';

export function haptic(ms: number | number[] = 15) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* no soportado */
  }
}

/** Lanza `n` estrellas desde (x,y) hasta el contador del HUD. */
export function flyStars(from: { x: number; y: number }, n: number, target = '#hud-stars') {
  const to = document.querySelector(target)?.getBoundingClientRect();
  if (!to) return;
  const tx = to.left + to.width / 2;
  const ty = to.top + to.height / 2;
  for (let i = 0; i < Math.min(n, 12); i++) {
    const s = document.createElement('div');
    s.className = 'fly-star';
    s.innerHTML = richHtml('★');
    document.body.append(s);
    const ox = (Math.random() - 0.5) * 80;
    const oy = (Math.random() - 0.5) * 60 - 30;
    s.animate(
      [
        { transform: `translate(${from.x}px, ${from.y}px) scale(0.3)`, opacity: 0 },
        { transform: `translate(${from.x + ox}px, ${from.y + oy}px) scale(1.3)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${tx}px, ${ty}px) scale(0.6)`, opacity: 0.9 },
      ],
      { duration: 800 + i * 70, easing: 'cubic-bezier(.5,0,.6,1)' },
    ).onfinish = () => {
      s.remove();
      const el = document.querySelector(target);
      el?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 200 });
    };
  }
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

/** Fuegos artificiales a pantalla completa. */
export function fireworks(ms = 2200) {
  const cv = document.createElement('canvas');
  cv.className = 'fx-canvas';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  document.body.append(cv);
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  const colors = ['#f6e05e', '#f56565', '#48bb78', '#4299e1', '#ed64a6', '#ffffff', '#ed8936'];
  const ps: Particle[] = [];
  const burst = () => {
    const x = innerWidth * (0.2 + Math.random() * 0.6);
    const y = innerHeight * (0.15 + Math.random() * 0.4);
    const c = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 50; i++) {
      const a = (i / 50) * Math.PI * 2;
      const sp = 2 + Math.random() * 4;
      ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color: c, size: 2 + Math.random() * 2 });
    }
  };
  const t0 = performance.now();
  let lastBurst = 0;
  const frame = (now: number) => {
    const el = now - t0;
    if (el < ms - 800 && now - lastBurst > 280) {
      burst();
      lastBurst = now;
    }
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.vx *= 0.985;
      p.life -= 0.012;
      if (p.life <= 0) continue;
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    if (el < ms) requestAnimationFrame(frame);
    else cv.remove();
  };
  requestAnimationFrame(frame);
}

/** Pequeña explosión de confeti en un punto. */
export function confetti(x: number, y: number) {
  const colors = ['#f6e05e', '#48bb78', '#4299e1', '#ed64a6'];
  for (let i = 0; i < 18; i++) {
    const d = document.createElement('div');
    d.className = 'confetti';
    d.style.background = colors[i % colors.length];
    document.body.append(d);
    const a = Math.random() * Math.PI * 2;
    const r = 40 + Math.random() * 70;
    d.animate(
      [
        { transform: `translate(${x}px, ${y}px) rotate(0)`, opacity: 1 },
        { transform: `translate(${x + Math.cos(a) * r}px, ${y + Math.sin(a) * r + 40}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
      ],
      { duration: 900, easing: 'cubic-bezier(.2,.8,.4,1)' },
    ).onfinish = () => d.remove();
  }
}

/** Lluvia de confeti (y opcionalmente estrellas doradas) a pantalla completa. */
export function confettiRain(ms = 3000, count = 120, stars = 0, style?: { colors: string[]; shape: 'rect' | 'coin' | 'heart' | 'flake' | 'star' }) {
  const cv = document.createElement('canvas');
  cv.className = 'fx-canvas';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  document.body.append(cv);
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  const colors = style?.colors ?? ['#f6e05e', '#f56565', '#48bb78', '#4299e1', '#ed64a6', '#9f7aea', '#ed8936'];
  const shape = style?.shape ?? 'rect';
  type P = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; star: boolean };
  const ps: P[] = [];
  const spawn = (star: boolean): P => ({
    x: Math.random() * innerWidth,
    y: -20 - Math.random() * innerHeight * 0.6,
    vx: (Math.random() - 0.5) * 2,
    vy: 2 + Math.random() * 3.5,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    w: 6 + Math.random() * 6,
    h: 4 + Math.random() * 6,
    c: colors[Math.floor(Math.random() * colors.length)],
    star,
  });
  for (let i = 0; i < count; i++) ps.push(spawn(false));
  for (let i = 0; i < stars; i++) ps.push(spawn(true));
  const t0 = performance.now();
  const frame = (now: number) => {
    const el = now - t0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const fade = Math.min(1, Math.max(0, (ms - el) / 600));
    ctx.globalAlpha = fade;
    for (const p of ps) {
      p.x += p.vx + Math.sin((el / 300) + p.r) * 0.6;
      p.y += p.vy;
      p.r += p.vr;
      if (p.y > innerHeight + 20 && el < ms - 1200) Object.assign(p, spawn(p.star), { y: -20 });
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      if (p.star) {
        ctx.font = '26px sans-serif';
        ctx.fillStyle = '#f6c92e';
        ctx.fillText('★', -9, 9);
      } else {
        ctx.fillStyle = p.c;
        drawShape(ctx, shape, p.w, p.h);
      }
      ctx.restore();
    }
    if (el < ms) requestAnimationFrame(frame);
    else cv.remove();
  };
  requestAnimationFrame(frame);
  setTimeout(() => cv.remove(), ms + 500);
}

function drawShape(ctx: CanvasRenderingContext2D, shape: string, w: number, h: number) {
  switch (shape) {
    case 'coin':
      // Moneda que gira (elipse que se estrecha)
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.6, h * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,100,10,.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      return;
    case 'heart': {
      const s = w * 0.11;
      ctx.beginPath();
      ctx.moveTo(0, 3 * s);
      ctx.bezierCurveTo(-7 * s, -2 * s, -3 * s, -7 * s, 0, -3 * s);
      ctx.bezierCurveTo(3 * s, -7 * s, 7 * s, -2 * s, 0, 3 * s);
      ctx.fill();
      return;
    }
    case 'flake':
      ctx.strokeStyle = ctx.fillStyle as string;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-w * 0.7, 0);
        ctx.lineTo(w * 0.7, 0);
        ctx.stroke();
      }
      return;
    case 'star':
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? w * 0.3 : w * 0.75;
        const a = (i * Math.PI) / 5;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.fill();
      return;
    default:
      ctx.fillRect(-w / 2, -h / 2, w, h);
  }
}

/** Temblor de pantalla. */
export function shake(el: HTMLElement = document.body, strength = 10, ms = 500) {
  const k: Keyframe[] = [];
  for (let i = 0; i <= 8; i++) {
    const f = (1 - i / 8) * strength;
    k.push({ transform: `translate(${(Math.random() - 0.5) * 2 * f}px, ${(Math.random() - 0.5) * 2 * f}px)` });
  }
  el.animate(k, { duration: ms });
}

/** Destello blanco. */
export function flash(ms = 450) {
  const d = document.createElement('div');
  d.className = 'fx-flash';
  document.body.append(d);
  d.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }).onfinish = () => d.remove();
}
