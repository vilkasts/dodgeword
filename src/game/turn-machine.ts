/**
 * Автомат хода (§15): состояния, переходы, шторки и дедлайны.
 *
 * Время приходит аргументом `now` (мс, как Date.now) — автомат его не
 * спрашивает. Дедлайны **вычисляются** из `revealedAt`, а не хранятся:
 * при восстановлении партии из снимка пересчитывать нечего, и сворачивание
 * приложения перестаёт быть особым случаем (§6, JUDGE-08).
 *
 * Проверено одноразовым скриптом: TRAP-02 — до раскрытия дедлайна нет ни в
 * одном режиме, после раскрытия в HARDCORE это ровно `revealedAt` + 45 с
 * (на 44-й секунде ещё не истёк); TRAP-01 — в NORMAL и EASY таймера ловушек
 * нет и после раскрытия; TRAP-03 и RESUME-03 — истечение уводит ход в
 * HANDOVER_TO_EXPLAINER с уже введёнными ловушками, а в NORMAL состояние не
 * меняется, сколько бы ни прошло времени.
 */

import { GameConfig, MS_IN_SECOND } from './config';
import { buyDisarm } from './shop';
import { scoreBombHit, scoreTurnEnd } from './scoring';
import type { TurnScore } from './scoring';
import type { PurchaseError, SimplePurchase } from './shop';
import type { GameMode, Tempo, Turn, TurnInState, TurnOutcome } from './types';

/** Состояния, из которых ведёт простой переход «дальше» (§15). */
type AdvanceableState =
  'SHOP' | 'TRAP_SETUP' | 'HANDOVER_TO_EXPLAINER' | 'EXPLAINER_SETUP' | 'HANDOVER_TO_JUDGE';

/** Состояния со шторкой: у них есть свой `revealedAt` (§2 RevealGate). */
type GatedState = 'TRAP_SETUP' | 'EXPLAINER_SETUP' | 'JUDGE_SETUP';

export type CreateTurnInput = {
  round: number;
  explainingTeam: Turn['explainingTeam'];
  trappingTeam: Turn['trappingTeam'];
  explainer: number;
  targetWord: string;
  /** §10 п.4: слово-реванш финала. */
  isRevengeWord: boolean;
};

/** Общие поля хода — выбираются явно, чтобы переходы не тащили лишнего. */
const turnCore = (turn: Turn): Omit<TurnInState<'SHOP'>, 'state'> => ({
  round: turn.round,
  explainingTeam: turn.explainingTeam,
  trappingTeam: turn.trappingTeam,
  explainer: turn.explainer,
  targetWord: turn.targetWord,
  isRevengeWord: turn.isRevengeWord,
  extraTraps: turn.extraTraps,
  activeCurse: turn.activeCurse,
});

/**
 * §5, §15: ход начинается с магазина, а до 3-го раунда магазина нет —
 * тогда сразу экран ловушек.
 */
export const createTurn = ({
  round,
  explainingTeam,
  trappingTeam,
  explainer,
  targetWord,
  isRevengeWord,
}: CreateTurnInput): Turn => {
  const core = {
    round,
    explainingTeam,
    trappingTeam,
    explainer,
    targetWord,
    isRevengeWord,
    extraTraps: 0,
    activeCurse: null,
  };

  if (round >= GameConfig.unlocksAtRound.shop) return { ...core, state: 'SHOP' };

  return { ...core, state: 'TRAP_SETUP', revealedAt: null, bombWords: [] };
};

/**
 * Переход «дальше» по цепочке §15. Состояния, которые завершаются событием
 * («Старт», подрыв, угадали), сюда не принимаются — их ведёт 2.6.3.
 */
export const advanceTurn = (turn: TurnInState<AdvanceableState>): Turn => {
  const core = turnCore(turn);

  if (turn.state === 'SHOP') {
    return { ...core, state: 'TRAP_SETUP', revealedAt: null, bombWords: [] };
  }

  if (turn.state === 'TRAP_SETUP') {
    // §6: незаполненные поля просто не дают ловушек — это проблема команды A.
    return { ...core, state: 'HANDOVER_TO_EXPLAINER', bombWords: turn.bombWords };
  }

  if (turn.state === 'HANDOVER_TO_EXPLAINER') {
    return {
      ...core,
      state: 'EXPLAINER_SETUP',
      bombWords: turn.bombWords,
      revealedAt: null,
      tempo: null,
      disarmedBombIndex: null,
    };
  }

  if (turn.state === 'EXPLAINER_SETUP') {
    return {
      ...core,
      state: 'HANDOVER_TO_JUDGE',
      bombWords: turn.bombWords,
      // §6: не выбранный темп фиксируется как NORMAL.
      tempo: turn.tempo ?? 'NORMAL',
      disarmedBombIndex: turn.disarmedBombIndex,
    };
  }

  return {
    ...core,
    state: 'JUDGE_SETUP',
    bombWords: turn.bombWords,
    tempo: turn.tempo,
    disarmedBombIndex: turn.disarmedBombIndex,
    revealedAt: null,
  };
};

/**
 * §6, INV-09: раскрытие шторки. Повторное касание отметку не сдвигает —
 * иначе таймер можно было бы перезапускать, коснувшись экрана ещё раз.
 */
export const revealTurn = (turn: TurnInState<GatedState>, now: number): Turn => {
  if (turn.revealedAt !== null) return turn;

  return { ...turn, revealedAt: now };
};

/**
 * Момент истечения таймера текущего состояния или null, если таймера нет:
 * шторка не раскрыта, режим без таймера ловушек, или состояние без таймера
 * вовсе (заслонки и магазин).
 */
export const turnDeadlineAt = (turn: Turn, gameMode: GameMode): number | null => {
  if (turn.state === 'TRAP_SETUP') {
    // §3.1: таймер ловушек есть только в HARDCORE.
    if (!GameConfig.modes[gameMode].hasTrapSetupTimer) return null;
    if (turn.revealedAt === null) return null;

    return turn.revealedAt + GameConfig.trapSetupDurationSec * MS_IN_SECOND;
  }

  if (turn.state === 'EXPLAINER_SETUP') {
    // §6: таймер подготовки действует во всех режимах.
    if (turn.revealedAt === null) return null;

    return turn.revealedAt + GameConfig.explainerSetupDurationSec * MS_IN_SECOND;
  }

  if (turn.state === 'RUNNING') {
    return turn.startedAt + GameConfig.tempo[turn.tempo].durationSec * MS_IN_SECOND;
  }

  return null;
};

/** Остаток в миллисекундах, не меньше нуля; null — таймера нет. */
export const remainingMs = (turn: Turn, gameMode: GameMode, now: number): number | null => {
  const deadlineAt = turnDeadlineAt(turn, gameMode);

  if (deadlineAt === null) return null;

  return Math.max(0, deadlineAt - now);
};

/** Истёк ли таймер состояния к моменту `now` (false, если таймера нет). */
export const isExpired = (turn: Turn, gameMode: GameMode, now: number): boolean => {
  const deadlineAt = turnDeadlineAt(turn, gameMode);

  return deadlineAt !== null && now >= deadlineAt;
};

// ─── Подготовка объясняющего (§6 экран 2) ────────────────────────────────

/**
 * Порядок темпов на экране (§6 экран 2): от медленного к быстрому, как в
 * таблице правил. Порядок — часть правил, а не вёрстки: «Молния» крайняя
 * справа потому, что она самая дорогая, и ряд читается как шкала риска.
 */
export const TEMPO_ORDER: readonly Tempo[] = ['NORMAL', 'FAST', 'LIGHTNING'];

/** §5: выбор темпа открывается со 2-го раунда; в 1-м он всегда NORMAL (EXPL-02). */
export const canChooseTempo = (round: number): boolean => round >= GameConfig.unlocksAtRound.tempo;

/**
 * §6: выбор темпа объясняющим. В раунде 1 выбора нет, поэтому попытка
 * его сделать ход не меняет — правило держится здесь, а не в экране.
 */
export const selectTempo = (
  turn: TurnInState<'EXPLAINER_SETUP'>,
  tempo: Tempo,
): TurnInState<'EXPLAINER_SETUP'> => {
  if (!canChooseTempo(turn.round)) return turn;

  return { ...turn, tempo };
};

export type DisarmResult =
  | {
      isAllowed: true;
      turn: TurnInState<'EXPLAINER_SETUP'>;
      purchase: SimplePurchase;
    }
  | { isAllowed: false; error: PurchaseError };

/**
 * §12: живые мины хода — все вписанные, кроме снятой разминированием.
 * Вычисляются, а не хранятся: снятая остаётся в `bombWords`, потому что
 * судья видит её на своём месте (правила 1.18).
 */
export const activeBombWords = (
  bombWords: readonly string[],
  disarmedBombIndex: number | null,
): readonly string[] => bombWords.filter((_, index) => index !== disarmedBombIndex);

/**
 * §6 экран 2, EXPL-05: разминирование по выбору — объясняющий снимает мину
 * с номером `index + 1`, не видя слова (правила 1.18). Выбор, а не
 * случайность: вся игра в том, чтобы угадать, куда соперник вписал очевидное.
 */
export const disarmBombWord = (
  turn: TurnInState<'EXPLAINER_SETUP'>,
  balance: number,
  index: number,
): DisarmResult => {
  const purchase = buyDisarm({
    balance,
    round: turn.round,
    hasDisarmed: turn.disarmedBombIndex !== null,
    bombCount: turn.bombWords.length,
  });

  if (!purchase.isAllowed) return purchase;

  const isKnownIndex = Number.isInteger(index) && index >= 0 && index < turn.bombWords.length;

  if (!isKnownIndex) return { isAllowed: false, error: 'NO_SUCH_BOMB' };

  return {
    isAllowed: true,
    turn: { ...turn, disarmedBombIndex: index },
    purchase: purchase.purchase,
  };
};

/**
 * Истёк дедлайн ловушек — ход идёт дальше сам: в HARDCORE незаполненные поля
 * так и остаются пустыми (TRAP-03). Если время ещё есть, ход возвращается как
 * есть.
 *
 * Подготовка объясняющего сюда **не** входит: с версии правил 1.13 её ноль
 * ничего не переводит, а только запирает слово (§6 экран 2, EXPL-04). Дальше
 * ход уводит кнопка, и «истёк ли таймер» остаётся вопросом к `isExpired`,
 * а не событием, меняющим состояние.
 */
export const advanceIfExpired = (
  turn: TurnInState<'TRAP_SETUP'>,
  gameMode: GameMode,
  now: number,
): Turn => {
  if (!isExpired(turn, gameMode, now)) return turn;

  return advanceTurn(turn);
};

// ─── Ход и завершающие события (§6 экран 3, §8) ──────────────────────────

/**
 * Что нужно знать, чтобы посчитать итог хода (§8).
 *
 * Баланс объясняющей команды берётся **на начало хода**: в EASY штрафы
 * обрезаются нулём, и результат зависит от того, с чего команда начала.
 */
export type TurnContext = {
  gameMode: GameMode;
  isFinalRound: boolean;
  explainingBalanceAtStart: number;
};

/** Ход после события и начисление, которое это событие принесло. */
export type TurnEvent = {
  turn: Turn;
  score: TurnScore;
};

const NO_SCORE: TurnScore = { explainingDelta: 0, trappingDelta: 0 };

/** §8, EASY: баланс объясняющей команды после `hits` подрывов. */
const balanceAfterHits = (startBalance: number, hits: number): number =>
  Math.max(0, startBalance - hits * GameConfig.easyBombPenaltyPoints);

/** §8, EASY: суммарное начисление за все подрывы хода. */
const easyHitsScore = (hits: number, startBalance: number): TurnScore => ({
  explainingDelta: balanceAfterHits(startBalance, hits) - startBalance,
  trappingDelta: hits * GameConfig.bombHitReward,
});

/** §6 экран 3: «Старт» — с этого момента идёт таймер темпа. */
export const startTurn = (
  turn: TurnInState<'JUDGE_SETUP'>,
  now: number,
): TurnInState<'RUNNING'> => ({
  ...turn,
  state: 'RUNNING',
  startedAt: now,
  hitBombWords: [],
  wrongGuesses: 0,
});

/** Собирает итог хода: подрывы EASY плюс начисление за завершающее событие. */
const finishTurn = (
  turn: TurnInState<'RUNNING'>,
  outcome: TurnOutcome,
  { gameMode, isFinalRound, explainingBalanceAtStart }: TurnContext,
): TurnEvent => {
  const endScore = scoreTurnEnd({ gameMode, outcome, tempo: turn.tempo, isFinalRound });

  // Подрывы начисляются отдельно только в EASY: в остальных режимах подрыв
  // и есть завершающее событие, его уже посчитал scoreTurnEnd (§8).
  const hitsScore = GameConfig.modes[gameMode].bombEndsTurn
    ? NO_SCORE
    : easyHitsScore(turn.hitBombWords.length, explainingBalanceAtStart);

  const total: TurnScore = {
    explainingDelta: hitsScore.explainingDelta + endScore.explainingDelta,
    trappingDelta: hitsScore.trappingDelta + endScore.trappingDelta,
  };

  return {
    turn: {
      ...turn,
      state: 'RESULT',
      outcome,
      pointsExplaining: total.explainingDelta,
      pointsTrapping: total.trappingDelta,
    },
    score: endScore,
  };
};

/**
 * §6 экран 3: судья коснулся ловушки.
 *
 * EASY — ловушка гаснет, ход продолжается (JUDGE-04); остальные режимы —
 * ход завершается немедленно (JUDGE-03). Повторное касание погашенной
 * ловушки и касание неизвестного слова ничего не меняют (§12).
 */
export const hitBombWord = (
  turn: TurnInState<'RUNNING'>,
  bombWord: string,
  context: TurnContext,
): TurnEvent => {
  // Снятая разминированием мина не срабатывает: подорвать на ней нельзя (JUDGE-02).
  const isKnown = activeBombWords(turn.bombWords, turn.disarmedBombIndex).includes(bombWord);
  const isAlreadyHit = turn.hitBombWords.includes(bombWord);

  if (!isKnown || isAlreadyHit) return { turn, score: NO_SCORE };

  const hitTurn: TurnInState<'RUNNING'> = {
    ...turn,
    hitBombWords: [...turn.hitBombWords, bombWord],
  };

  if (GameConfig.modes[context.gameMode].bombEndsTurn) {
    return finishTurn(hitTurn, 'BOMB_HIT', context);
  }

  // EASY: штраф считается от баланса на момент подрыва, а не от начального.
  const balanceNow = balanceAfterHits(context.explainingBalanceAtStart, turn.hitBombWords.length);

  return { turn: hitTurn, score: scoreBombHit(balanceNow) };
};

/** §6 экран 3: «Угадали!» — слово засчитано даже после подрывов в EASY. */
export const guessWord = (turn: TurnInState<'RUNNING'>, context: TurnContext): TurnEvent =>
  finishTurn(turn, 'GUESSED', context);

/** §6 экран 3: «Время вышло» — ручная фиксация досрочно. */
export const timeoutTurn = (turn: TurnInState<'RUNNING'>, context: TurnContext): TurnEvent =>
  finishTurn(turn, 'TIMEOUT', context);

/** §9: усложнение «Три попытки» активно в этом ходу. */
export const hasGuessLimit = (turn: Turn): boolean =>
  turn.activeCurse?.curse.id === 'THREE_GUESSES';

/**
 * §9, JUDGE-07: неверный вариант при усложнении «Три попытки».
 * Третий промах завершает ход как TIMEOUT.
 */
export const registerWrongGuess = (
  turn: TurnInState<'RUNNING'>,
  context: TurnContext,
): TurnEvent => {
  if (!hasGuessLimit(turn)) return { turn, score: NO_SCORE };

  const wrongGuesses = turn.wrongGuesses + 1;
  const missedTurn: TurnInState<'RUNNING'> = { ...turn, wrongGuesses };

  if (wrongGuesses >= GameConfig.curseParams.threeGuessesAttempts) {
    return finishTurn(missedTurn, 'TIMEOUT', context);
  }

  return { turn: missedTurn, score: NO_SCORE };
};

/**
 * §6, JUDGE-06/08: таймер истёк — ход завершается сам. Это не событие таймера,
 * а вопрос «при этом `now` ход ещё идёт?», поэтому сворачивание приложения
 * на любое время даёт тот же результат, что непрерывная работа.
 */
export const finishIfExpired = (
  turn: TurnInState<'RUNNING'>,
  context: TurnContext,
  now: number,
): TurnEvent => {
  if (!isExpired(turn, context.gameMode, now)) return { turn, score: NO_SCORE };

  return finishTurn(turn, 'TIMEOUT', context);
};
