// Glicko-2 simplificado: una partida por periodo (jugador vs puzzle).
export interface Rating {
  r: number; // rating
  rd: number; // desviación
  vol: number; // volatilidad
}

export const INITIAL_RATING: Rating = { r: 1000, rd: 250, vol: 0.06 };
const SCALE = 173.7178;
const TAU = 0.5;
const PUZZLE_RD = 75;
const MIN_RD = 45; // evita que el rating se "congele"
const MAX_RD = 350;

const g = (phi: number) => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
const E = (mu: number, muJ: number, phiJ: number) => 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));

/** Probabilidad esperada de resolver un puzzle de `puzzleRating`. */
export function expectedScore(player: Rating, puzzleRating: number): number {
  return E((player.r - 1500) / SCALE, (puzzleRating - 1500) / SCALE, PUZZLE_RD / SCALE);
}

/**
 * Actualiza el rating tras un puzzle.
 * score: 1 = resuelto limpio, 0.5 = resuelto con ayuda, 0 = fallado.
 */
export function updateRating(player: Rating, puzzleRating: number, score: number): Rating {
  const mu = (player.r - 1500) / SCALE;
  const phi = player.rd / SCALE;
  const muJ = (puzzleRating - 1500) / SCALE;
  const phiJ = PUZZLE_RD / SCALE;
  const gJ = g(phiJ);
  const e = E(mu, muJ, phiJ);
  const v = 1 / (gJ * gJ * e * (1 - e));
  const delta = v * gJ * (score - e);

  // Volatilidad (algoritmo de Illinois)
  const a = Math.log(player.vol * player.vol);
  const f = (x: number) => {
    const ex = Math.exp(x);
    return (ex * (delta * delta - phi * phi - v - ex)) / (2 * (phi * phi + v + ex) ** 2) - (x - a) / (TAU * TAU);
  };
  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v);
  else {
    let k = 1;
    while (f(a - k * TAU) < 0) k++;
    B = a - k * TAU;
  }
  let fA = f(A);
  let fB = f(B);
  for (let i = 0; i < 60 && Math.abs(B - A) > 1e-6; i++) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else fA /= 2;
    B = C;
    fB = fC;
  }
  const vol = Math.exp(A / 2);
  const phiStar = Math.sqrt(phi * phi + vol * vol);
  const phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muNew = mu + phiNew * phiNew * gJ * (score - e);

  return {
    r: Math.round(muNew * SCALE + 1500),
    rd: Math.min(MAX_RD, Math.max(MIN_RD, phiNew * SCALE)),
    vol,
  };
}
