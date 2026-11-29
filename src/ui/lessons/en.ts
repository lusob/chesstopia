// Short lessons in English (same structure as the Spanish ones).
import type { ThemeId } from '../../progression/techTree';
import type { Lesson } from './index';

export const LESSONS_EN: Record<ThemeId, Lesson> = {
  mateIn1: {
    emoji: '♚',
    intro: 'Checkmate wins the game: the king is attacked and has no way out.',
    points: ['First, look at every possible check.', 'For each check, see if the king can run, block or capture.', 'If it can’t do anything… it’s mate!'],
    tip: 'Checks, captures and threats: in that order.',
  },
  hangingPiece: {
    emoji: '🎁',
    intro: 'A hanging piece is one that nobody defends. It’s a gift!',
    points: ['Before moving, check which enemy pieces are undefended.', 'Count attackers and defenders.', 'And make sure your own pieces aren’t left hanging.'],
    tip: 'Always ask: what did my opponent leave unprotected?',
  },
  fork: {
    emoji: '🍴',
    intro: 'A fork attacks two pieces at once with a single one. Your opponent can only save one.',
    points: ['The knight is the king of forks.', 'Look for kings and queens a knight’s jump from the same square.', 'Pawns and queens can fork too.'],
    tip: 'Check + attack on another piece is the strongest fork.',
  },
  backRankMate: {
    emoji: '🧱',
    intro: 'A castled king behind its pawns can get trapped on its first rank.',
    points: ['If the king has no escape squares, look at its back rank.', 'A rook or queen landing there with check can mate.', 'To defend, make some “luft” by moving a pawn.'],
    tip: 'King with no air + open rank = back-rank mate.',
  },
  pawnEndgame: {
    emoji: '♟',
    intro: 'In pawn endgames every tempo counts: the king becomes an attacking piece.',
    points: ['Activate your king towards the centre and the pawns.', 'Opposition: kings facing each other with one square between them.', 'A distant passed pawn distracts the enemy king.'],
    tip: 'Count the moves: who promotes first?',
  },
  pin: {
    emoji: '📌',
    intro: 'A pin freezes a piece because there’s a more valuable one behind it.',
    points: ['Bishops, rooks and queens pin along lines.', 'A piece pinned to the king can’t move at all.', 'Attack the pinned piece with a pawn!'],
    tip: 'Pinned piece = piece that doesn’t defend.',
  },
  mateIn2: {
    emoji: '②',
    intro: 'Mate in 2: a move that forces your opponent, then mate.',
    points: ['The first move is usually a check or a huge threat.', 'Think: how can your opponent reply?', 'Sometimes the first move is a sacrifice.'],
    tip: 'Picture the final mate and find the way there.',
  },
  promotion: {
    emoji: '👑',
    intro: 'A pawn that reaches the last rank turns into a queen (or another piece).',
    points: ['Passed pawns must be pushed.', 'Deflect or block the piece guarding the promotion square.', 'Sometimes promoting to a knight gives check.'],
    tip: 'A pawn about to promote is worth almost a queen!',
  },
  skewer: {
    emoji: '🍢',
    intro: 'A skewer is a reverse pin: you attack the valuable piece and, when it moves, win the one behind.',
    points: ['Look for a king or queen lined up with another piece.', 'Attack along that line with a bishop, rook or queen.', 'It often starts with a check.'],
    tip: 'Most valuable first, then whatever is behind.',
  },
  discoveredAttack: {
    emoji: '💥',
    intro: 'Moving one piece “uncovers” an attack by another piece behind it.',
    points: ['Put a piece in front of your rook, bishop or queen.', 'When you move it away, attack something with it too.', 'If you uncover a check, your opponent can only deal with the check!'],
    tip: 'Two attacks with a single move.',
  },
  rookEndgame: {
    emoji: '♜',
    intro: 'Rook endgames are the most common endgames in chess.',
    points: ['Rooks belong behind passed pawns.', 'Cut off the enemy king with your rook along a rank or file.', 'An active rook is worth more than a pawn.'],
    tip: 'Active rook, active king.',
  },
  deflection: {
    emoji: '↪',
    intro: 'Deflection forces a defending piece away from the job it was doing.',
    points: ['Look for pieces defending two things at once.', 'Offer something it has to capture.', 'Once it leaves, what it defended falls.'],
    tip: 'Who’s defending? Chase it away!',
  },
  sacrifice: {
    emoji: '🔥',
    intro: 'A sacrifice gives up material on purpose to get something better: mate or more material.',
    points: ['Look at the “impossible” moves: giving up the queen, a rook…', 'Calculate to the end: what does your opponent win, and what do you?', 'Sacrifices near the king often end in mate.'],
    tip: 'Give to get more.',
  },
  mateIn3: {
    emoji: '③',
    intro: 'Mate in 3: forcing moves (checks and captures) that end in mate.',
    points: ['Start with checks: they limit your opponent’s replies.', 'Take away the king’s escape squares.', 'Visualise the final position before you move.'],
    tip: 'Force your opponent on every move.',
  },
};
