// Lecciones cortas: explicación + práctica interactiva con un puzzle fácil del tema.
import type { ThemeId } from '../../progression/techTree';
import { getLang } from '../../i18n';
import { LESSONS_EN } from './en';

export interface Lesson {
  emoji: string;
  intro: string;
  points: string[];
  tip: string;
}

export const LESSONS_ES: Record<ThemeId, Lesson> = {
  mateIn1: {
    emoji: '♚',
    intro: 'El jaque mate gana la partida: el rey está atacado y no tiene escapatoria.',
    points: ['Busca primero todos los jaques posibles.', 'Para cada jaque, mira si el rey puede huir, tapar o capturar.', 'Si no puede hacer nada… ¡es mate!'],
    tip: 'Jaques, capturas y amenazas: en ese orden.',
  },
  hangingPiece: {
    emoji: '🎁',
    intro: 'Una pieza colgada es una pieza que nadie defiende. ¡Es un regalo!',
    points: ['Antes de mover, mira qué piezas rivales no tienen defensa.', 'Cuenta atacantes y defensores.', 'Y cuida que tus piezas no se queden colgadas.'],
    tip: 'Pregúntate siempre: ¿qué ha dejado sin proteger mi rival?',
  },
  fork: {
    emoji: '🍴',
    intro: 'Una horquilla es atacar dos piezas a la vez con una sola. El rival solo puede salvar una.',
    points: ['El caballo es el rey de las horquillas.', 'Busca reyes y damas a un salto de caballo de la misma casilla.', 'Los peones y la dama también pueden hacer horquillas.'],
    tip: 'Un jaque + ataque a otra pieza es la horquilla más fuerte.',
  },
  backRankMate: {
    emoji: '🧱',
    intro: 'El rey enrocado tras sus peones puede quedar encerrado en su primera fila.',
    points: ['Si el rey no tiene casillas de escape, mira su fila de fondo.', 'Una torre o dama que llega ahí con jaque puede dar mate.', 'Para defenderte, abre una “ventanita” moviendo un peón.'],
    tip: 'Rey sin aire + fila abierta = mate del pasillo.',
  },
  pawnEndgame: {
    emoji: '♟',
    intro: 'En los finales de peones cada tiempo cuenta: el rey es una pieza de ataque.',
    points: ['Activa tu rey hacia el centro y los peones.', 'La oposición: los reyes enfrentados con una casilla en medio.', 'Un peón pasado lejano distrae al rey rival.'],
    tip: 'Cuenta las jugadas: ¿quién corona antes?',
  },
  pin: {
    emoji: '📌',
    intro: 'Una clavada inmoviliza una pieza porque detrás hay otra más valiosa.',
    points: ['Alfiles, torres y damas clavan en línea.', 'Una pieza clavada al rey no puede moverse.', '¡Ataca la pieza clavada con un peón!'],
    tip: 'Pieza clavada = pieza que no defiende.',
  },
  mateIn2: {
    emoji: '②',
    intro: 'Mate en 2: una jugada que obliga al rival, y después el mate.',
    points: ['La primera jugada suele ser un jaque o una amenaza enorme.', 'Piensa: ¿qué puede responder el rival?', 'A veces la primera jugada es un sacrificio.'],
    tip: 'Imagina el mate final y busca cómo llegar a él.',
  },
  promotion: {
    emoji: '👑',
    intro: 'Un peón que llega al final se convierte en dama (o en otra pieza).',
    points: ['Los peones pasados deben empujarse.', 'Aparta o bloquea a la pieza que vigila la casilla de coronación.', 'A veces es mejor coronar caballo para dar jaque.'],
    tip: '¡Un peón a punto de coronar vale casi una dama!',
  },
  skewer: {
    emoji: '🍢',
    intro: 'La ensartada es una clavada al revés: atacas la pieza valiosa y, al apartarse, ganas la de detrás.',
    points: ['Busca rey o dama alineados con otra pieza.', 'Ataca con alfil, torre o dama por esa línea.', 'Suele empezar con un jaque.'],
    tip: 'Primero lo más valioso, después lo que hay detrás.',
  },
  discoveredAttack: {
    emoji: '💥',
    intro: 'Al mover una pieza, “destapas” el ataque de otra que estaba detrás.',
    points: ['Pon una pieza delante de tu torre, alfil o dama.', 'Al apartarla, ataca algo con ella también.', 'Si destapas un jaque, ¡el rival solo puede atender al jaque!'],
    tip: 'Dos ataques con una sola jugada.',
  },
  rookEndgame: {
    emoji: '♜',
    intro: 'Los finales de torres son los más frecuentes del ajedrez.',
    points: ['Las torres van detrás de los peones pasados.', 'Corta al rey rival con tu torre por una fila o columna.', 'Una torre activa vale más que un peón.'],
    tip: 'Torre activa, rey activo.',
  },
  deflection: {
    emoji: '↪',
    intro: 'Desviar es obligar a una pieza defensora a irse de donde estaba trabajando.',
    points: ['Busca piezas que defienden dos cosas a la vez.', 'Ofrece algo que tenga que capturar.', 'Cuando se va, lo que defendía cae.'],
    tip: '¿Quién defiende? ¡Échalo de ahí!',
  },
  sacrifice: {
    emoji: '🔥',
    intro: 'Sacrificar es entregar material a propósito para conseguir algo mejor: mate o más material.',
    points: ['Mira las jugadas “imposibles”: entregar la dama, una torre…', 'Calcula hasta el final: ¿qué gana el rival y qué ganas tú?', 'Los sacrificios cerca del rey suelen acabar en mate.'],
    tip: 'Dar para recibir más.',
  },
  mateIn3: {
    emoji: '③',
    intro: 'Mate en 3: jugadas forzadas (jaques y capturas) que acaban en mate.',
    points: ['Empieza por los jaques: reducen las respuestas del rival.', 'Cierra las casillas de escape del rey.', 'Visualiza la posición final antes de mover.'],
    tip: 'Fuerza al rival en cada jugada.',
  },
};

/** Lección del tema en el idioma actual. */
export const lessonFor = (id: ThemeId): Lesson => (getLang() === 'es' ? LESSONS_ES : LESSONS_EN)[id];
