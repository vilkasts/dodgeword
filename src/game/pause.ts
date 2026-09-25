import type { BlitzRound, Game, TeamId, Turn } from './types';

/**
 * Пауза партии (§12, §14, §15, правила 1.23): «доиграем завтра».
 *
 * Пауза — свойство партии, а не состояние хода: `pausedAt` ставится поверх
 * любого состояния, и ход остаётся в нём же. Часы на паузе стоят не потому,
 * что таймеры кто-то останавливает, — таймеров как объектов нет, есть отметки
 * начала. Возобновление сдвигает их на длину паузы, и `turnDeadlineAt`,
 * `isExpired`, `blitzDeadlineAt` дают тот же остаток, что в момент паузы, не
 * зная о паузе ничего.
 *
 * Сверено одноразовым скриптом (прогон 2026-09-24):
 *   RESUME-02  FAST 30 с, прошло 12 с, пауза, сутки → «Продолжаем»: осталось
 *              18 с, ход не истёк; без паузы через сутки — истёк (как было)
 *   RESUME-03  HARDCORE, мины: осталось 20 с, пауза 10 мин → снова 20 с,
 *              автоперехода нет (advanceIfExpired не трогает ход)
 *   PAUSE-02   свёрнуто на 10 с при 18 с остатка → после возврата 18 с
 *   §12        объясняющий: остаток подготовки сохранён; нераскрытая шторка
 *              (revealedAt null) остаётся null; блиц: остаток сохранён,
 *              ещё не начатый блиц-ход (startedAt null) не трогается
 *   —          вторая пауза не сдвигает первую отметку; возобновление без
 *              паузы и доигранная партия не меняются; часы, ушедшие назад
 *              (now < pausedAt), не дают отрицательного сдвига
 */

/**
 * У кого телефон в этом состоянии хода (§6): экран паузы называет его, чтобы
 * «Продолжаем» нажала та команда, чей экран откроется, — секрет не должен
 * всплыть перед всей компанией (правила 1.23). null — итоги хода, их смотрят
 * все вместе.
 */
export type PhoneHolder = { team: TeamId; explainer: number | null } | null;

export const phoneHolder = (turn: Turn): PhoneHolder => {
  // Объясняющий держит телефон на своём экране и на заслонке перед судьёй.
  if (turn.state === 'EXPLAINER_SETUP' || turn.state === 'HANDOVER_TO_JUDGE') {
    return { team: turn.explainingTeam, explainer: turn.explainer };
  }

  if (turn.state === 'RESULT') return null;

  // Магазин, мины, заслонка перед объясняющим и судья — у минирующей (§6).
  return { team: turn.miningTeam, explainer: null };
};

/** Партия на паузе: ни один таймер не идёт (§12). */
export const isGamePaused = (game: Game): boolean => game.pausedAt !== null;

/**
 * Поставить партию на паузу. Повторная пауза отметку не двигает: иначе
 * сворачивание приложения на экране паузы «съело» бы часть уже стоящей паузы.
 * Доигранную партию ставить на паузу незачем — таймеров в ней нет.
 */
export const pauseGame = (game: Game, now: number): Game => {
  if (game.pausedAt !== null || game.result !== null) return game;

  return { ...game, pausedAt: now };
};

const shiftTurn = (turn: Turn, pauseMs: number): Turn => {
  if (turn.state === 'RUNNING') return { ...turn, startedAt: turn.startedAt + pauseMs };

  if (
    turn.state === 'MINE_SETUP' ||
    turn.state === 'EXPLAINER_SETUP' ||
    turn.state === 'JUDGE_SETUP'
  ) {
    // Нераскрытая шторка остаётся нераскрытой: её таймер ещё не начинался.
    if (turn.revealedAt === null) return turn;

    return { ...turn, revealedAt: turn.revealedAt + pauseMs };
  }

  return turn;
};

/**
 * Сдвигаются все начатые блиц-ходы, а не только текущий: равный сдвиг всех
 * отметок сохраняет «кончился ли ход» для каждого из них — истёкший до паузы
 * остаётся истёкшим, потому что и дедлайн, и «сейчас» сдвинулись одинаково.
 */
const shiftBlitzRounds = (rounds: readonly BlitzRound[], pauseMs: number): BlitzRound[] =>
  rounds.map((round) => ({
    ...round,
    turns: round.turns.map((turn) =>
      turn.startedAt === null ? turn : { ...turn, startedAt: turn.startedAt + pauseMs },
    ),
  }));

/**
 * Снять паузу: отметки начала сдвигаются на её длину, и каждый таймер
 * продолжает с остатка на момент паузы — хоть через минуту, хоть назавтра.
 */
export const resumeGame = (game: Game, now: number): Game => {
  if (game.pausedAt === null) return game;

  // Часы устройства могли уйти назад (смена пояса, ручная настройка): тогда
  // пауза считается нулевой, а не отрицательной — таймер не должен «съесть» время.
  const pauseMs = Math.max(0, now - game.pausedAt);

  return {
    ...game,
    pausedAt: null,
    currentTurn: game.currentTurn === null ? null : shiftTurn(game.currentTurn, pauseMs),
    blitzRounds: shiftBlitzRounds(game.blitzRounds, pauseMs),
    // Идущий ход блица тоже: его таймер стоит на паузе, как у всех (§12).
    currentBlitzTurn:
      game.currentBlitzTurn === null || game.currentBlitzTurn.startedAt === null
        ? game.currentBlitzTurn
        : { ...game.currentBlitzTurn, startedAt: game.currentBlitzTurn.startedAt + pauseMs },
  };
};
