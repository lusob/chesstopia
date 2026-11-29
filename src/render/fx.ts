// Efectos DOM: ★ volando al contador, fuegos artificiales, confeti y háptica.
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
    s.textContent = '★';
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
