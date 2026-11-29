// Sonidos cortos sintetizados con WebAudio (sin ficheros: funcionan offline y pesan 0 KB).
type Kind = 'move' | 'capture' | 'good' | 'wrong' | 'solved' | 'star' | 'levelup' | 'click' | 'fog' | 'win' | 'lose' | 'epic' | 'drum' | 'tick';

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(v: boolean) {
  enabled = v;
}

function ac(): AudioContext | null {
  if (!enabled) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, slideTo?: number) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(start: number, dur: number, vol = 0.2, hp = 800) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + start;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export function sfx(kind: Kind) {
  switch (kind) {
    case 'move':
      noise(0, 0.06, 0.35, 1800);
      tone(220, 0, 0.06, 'triangle', 0.08);
      break;
    case 'capture':
      noise(0, 0.1, 0.5, 900);
      tone(160, 0, 0.1, 'square', 0.06);
      break;
    case 'click':
      tone(660, 0, 0.05, 'triangle', 0.08);
      break;
    case 'good':
      tone(660, 0, 0.1, 'triangle');
      tone(880, 0.08, 0.14, 'triangle');
      break;
    case 'wrong':
      tone(300, 0, 0.18, 'sawtooth', 0.08, 180);
      break;
    case 'solved':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', 0.16));
      break;
    case 'star':
      tone(1320, 0, 0.08, 'sine', 0.1);
      tone(1760, 0.05, 0.12, 'sine', 0.08);
      break;
    case 'levelup':
      [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.25, 'square', 0.06));
      break;
    case 'fog':
      noise(0, 0.5, 0.08, 400);
      break;
    case 'win':
      [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.25, 'triangle', 0.16));
      break;
    case 'drum':
      for (let i = 0; i < 14; i++) noise(i * 0.06, 0.08, 0.15 + i * 0.02, 120);
      break;
    case 'tick':
      tone(1400 + Math.random() * 300, 0, 0.05, 'triangle', 0.07);
      break;
    case 'epic': {
      // Fanfarria larga con acordes
      const seq: [number[], number, number][] = [
        [[392, 523], 0, 0.18],
        [[392, 523], 0.2, 0.18],
        [[392, 523], 0.4, 0.18],
        [[523, 659, 784], 0.6, 0.5],
        [[466, 587, 698], 1.1, 0.35],
        [[523, 659, 784], 1.45, 0.3],
        [[587, 740, 880], 1.75, 0.3],
        [[659, 784, 1047], 2.05, 1.0],
      ];
      for (const [fs, at, d] of seq) for (const f of fs) tone(f, at, d, 'square', 0.05);
      for (const [fs, at, d] of seq) tone(fs[0] / 2, at, d, 'triangle', 0.12);
      break;
    }
    case 'lose':
      [392, 370, 349, 330].forEach((f, i) => tone(f, i * 0.2, 0.3, 'triangle', 0.12));
      break;
  }
}
