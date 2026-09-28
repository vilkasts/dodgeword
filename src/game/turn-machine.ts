/**
 * Автомат хода (§15): состояния, переходы, шторки и дедлайны.
 *
 * Время приходит аргументом `now` (мс, как Date.now) — автомат его не
 * спрашивает. Дедлайны **вычисляются** из `revealedAt`, а не хранятся:
 * при восстановлении партии из снимка пересчитывать нечего, и сворачивание
 * приложения перестаёт быть особым случаем (§6, JUDGE-08).
 *
 * Проверено одноразовым скриптом: MINE-02 — до раскрытия дедлайна нет ни в
 * одном режиме, после раскрытия в HARDCORE это ровно `revealedAt` + 45 с
 * (на 44-й секунде ещё не истёк); MINE-01 — в NORMAL и EASY таймера мин
 * нет и после раскрытия; MINE-03 и RESUME-03 — истечение уводит ход в
 * HANDOVER_TO_EXPLAINER с уже введёнными минами, а в NORMAL состояние не
 * меняется, сколько бы ни прошло времени.
 *
 * Исправление итога (правила 1.24) сверено одноразовым скриптом с
 * `applyTurnResult` поверх — 27 проверок:
 *   SCORE-08  NORMAL FAST, подрыв «море» → угадали: Киты +2, Совы 0;
 *             после «Дальше» 6 : 2, слово не в провалах, подрывов 0
 *   SCORE-09  финал «Молния», угадали +6 → подрыв на №3: 0 / +1, итог 3 : 6,
 *             слово в провалах, подрывов 1; снятая №2, две мины и подрыв
 *             без мины (NO_MINE_CHOSEN) отклонены
 *   SCORE-10  время вышло → угадали: +1
 *   SCORE-11  EASY, Киты 3, подрывы «пляж»+«вода», угадали (−1 / +2):
 *             снять «вода» → 0 / +1; добавить «песок» → −2 / +3, итог 1 : 3;
 *             три подрыва от баланса 1 → 0 / +3 (штраф обрезан нулём);
 *             подрыв как исход и повтор мины в EASY отклонены
 *   SCORE-12  тот же итог — UNCHANGED (подрывы EASY без учёта порядка),
 *             другая мина — изменение; исправить и вернуть назад — числа
 *             прежние, `isCorrected` остаётся
 *
 * «Хардкор» (правила 1.25) сверен скриптом вместе с магазином, раскрытием и
 * инвариантами — 30 проверок:
 *   ROUND-05   HARDCORE: р1 [TEMPO], р2 [SHOP, DISARM], р3 [], р5 [FINAL];
 *              NORMAL: р1 [], р2 [TEMPO], р3 [SHOP], р4 [DISARM]; темп в р1 —
 *              только HARDCORE; ход р2 HARDCORE начинается магазином, NORMAL —
 *              минами; пакость в р2 HARDCORE можно, в NORMAL — закрыто
 *   EXPL-10    HARDCORE р1 — закрыто; р2 баланс 1 — не хватает; баланс 3 →
 *              цена 2, остаток 1; NORMAL р4 — цена 1, р2 — закрыто
 *   JUDGE-09…12  четыре неверных — ход идёт (отмена была до правил 1.26); пятый →
 *              ANSWERS_OUT 0 : 0, инварианты молчат; в NORMAL событие — пустое
 *   SCORE-13   Киты 4, Совы 2 → 4 : 2, слово в проваленных
 *   SCORE-14   в окне HARDCORE четыре исхода, NORMAL — три; ANSWERS_OUT →
 *              GUESSED +1 (отметки 5 остаются), обратно — 0 : 0
 *   §12        6 неверных в HARDCORE, 1 в NORMAL, ANSWERS_OUT в NORMAL —
 *              нарушения; темп FAST в р1 — нарушение только в NORMAL
 */

import { GameConfig, MS_IN_SECOND } from './config';
import { isTempoLockedByTwist, tempoDurationSec } from './final';
import { buyDisarm } from './shop';
import { bombHitPoints, scoreBombHit, scoreTurnEnd } from './scoring';
import type { TurnScore } from './scoring';
import type { PurchaseError, SimplePurchase } from './shop';
import type {
  ActivePrank,
  FinalTwistId,
  FinishedTurn,
  GameMode,
  ResultCorrection,
  Tempo,
  Turn,
  TurnInState,
  TurnOutcome,
} from './types';

/** Состояния, из которых ведёт простой переход «дальше» (§15). */
type AdvanceableState =
  'SHOP' | 'MINE_SETUP' | 'HANDOVER_TO_EXPLAINER' | 'EXPLAINER_SETUP' | 'HANDOVER_TO_JUDGE';

/** Состояния со шторкой: у них есть свой `revealedAt` (§2 RevealGate). */
type GatedState = 'MINE_SETUP' | 'EXPLAINER_SETUP' | 'JUDGE_SETUP';

export type CreateTurnInput = {
  round: number;
  explainingTeam: Turn['explainingTeam'];
  miningTeam: Turn['miningTeam'];
  explainer: number;
  targetWord: string;
  /** §5: с какого раунда магазин — свойство режима (правила 1.25). */
  gameMode: GameMode;
};

/** Общие поля хода — выбираются явно, чтобы переходы не тащили лишнего. */
const turnCore = (turn: Turn): Omit<TurnInState<'SHOP'>, 'state'> => ({
  round: turn.round,
  explainingTeam: turn.explainingTeam,
  miningTeam: turn.miningTeam,
  explainer: turn.explainer,
  targetWord: turn.targetWord,
  extraMines: turn.extraMines,
  activePrank: turn.activePrank,
});

/**
 * §5, §15: ход начинается с магазина, а до раунда магазина (3-го, в HARDCORE
 * 2-го) его нет — тогда сразу экран мин.
 */
export const createTurn = ({
  round,
  explainingTeam,
  miningTeam,
  explainer,
  targetWord,
  gameMode,
}: CreateTurnInput): Turn => {
  const core = {
    round,
    explainingTeam,
    miningTeam,
    explainer,
    targetWord,
    extraMines: 0,
    activePrank: null,
  };

  if (round >= GameConfig.modes[gameMode].unlocksAtRound.shop) return { ...core, state: 'SHOP' };

  return { ...core, state: 'MINE_SETUP', revealedAt: null, bombWords: [] };
};

/**
 * Переход «дальше» по цепочке §15. Состояния, которые завершаются событием
 * («Старт», подрыв, угадали), сюда не принимаются — их ведёт 2.6.3.
 */
export const advanceTurn = (turn: TurnInState<AdvanceableState>): Turn => {
  const core = turnCore(turn);

  if (turn.state === 'SHOP') {
    return { ...core, state: 'MINE_SETUP', revealedAt: null, bombWords: [] };
  }

  if (turn.state === 'MINE_SETUP') {
    // §6: незаполненные поля просто не дают мин — это проблема команды A.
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
 * шторка не раскрыта, режим без таймера мин, или состояние без таймера
 * вовсе (заслонки и магазин).
 */
export const turnDeadlineAt = (
  turn: Turn,
  gameMode: GameMode,
  finalTwist: FinalTwistId | null,
): number | null => {
  if (turn.state === 'MINE_SETUP') {
    // §3.1: таймер мин — в NORMAL и HARDCORE (правила 1.27), в EASY его нет.
    const { mineSetupDurationSec } = GameConfig.modes[gameMode];

    if (mineSetupDurationSec === null) return null;
    if (turn.revealedAt === null) return null;

    return turn.revealedAt + mineSetupDurationSec * MS_IN_SECOND;
  }

  if (turn.state === 'EXPLAINER_SETUP') {
    // §6: таймер подготовки действует во всех режимах.
    if (turn.revealedAt === null) return null;

    return turn.revealedAt + GameConfig.explainerSetupDurationSec * MS_IN_SECOND;
  }

  if (turn.state === 'RUNNING') {
    // §10 п.6: «Полвремени» укорачивает темп финала — та же функция, что у экранов.
    return turn.startedAt + tempoDurationSec(turn.tempo, turn.round, finalTwist) * MS_IN_SECOND;
  }

  return null;
};

/** Остаток в миллисекундах, не меньше нуля; null — таймера нет. */
export const remainingMs = (
  turn: Turn,
  gameMode: GameMode,
  finalTwist: FinalTwistId | null,
  now: number,
): number | null => {
  const deadlineAt = turnDeadlineAt(turn, gameMode, finalTwist);

  if (deadlineAt === null) return null;

  return Math.max(0, deadlineAt - now);
};

/** Истёк ли таймер состояния к моменту `now` (false, если таймера нет). */
export const isExpired = (
  turn: Turn,
  gameMode: GameMode,
  finalTwist: FinalTwistId | null,
  now: number,
): boolean => {
  const deadlineAt = turnDeadlineAt(turn, gameMode, finalTwist);

  return deadlineAt !== null && now >= deadlineAt;
};

// ─── Подготовка объясняющего (§6 экран 2) ────────────────────────────────

/**
 * Порядок темпов на экране (§6 экран 2): от медленного к быстрому, как в
 * таблице правил. Порядок — часть правил, а не вёрстки: «Молния» крайняя
 * справа потому, что она самая дорогая, и ряд читается как шкала риска.
 */
export const TEMPO_ORDER: readonly Tempo[] = ['NORMAL', 'FAST', 'LIGHTNING'];

/**
 * §5: выбор темпа открывается со 2-го раунда, в 1-м он всегда NORMAL (EXPL-02);
 * в HARDCORE — с 1-го: темп бесплатный, очки для него не нужны (ROUND-05).
 */
export const canChooseTempo = (round: number, gameMode: GameMode): boolean =>
  round >= GameConfig.modes[gameMode].unlocksAtRound.tempo;

/**
 * §6: выбор темпа объясняющим. В раунде 1 выбора нет, поэтому попытка
 * его сделать ход не меняет — правило держится здесь, а не в экране.
 * Так же под «Темпом вслепую» (§10 п.6, FINAL-08): после раскрытия слова темп
 * заперт, и выбранный до него — выбранный или обычный — остаётся.
 */
export const selectTempo = (
  turn: TurnInState<'EXPLAINER_SETUP'>,
  tempo: Tempo,
  gameMode: GameMode,
  finalTwist: FinalTwistId | null,
): TurnInState<'EXPLAINER_SETUP'> => {
  if (!canChooseTempo(turn.round, gameMode)) return turn;
  if (isTempoLockedByTwist(turn.round, finalTwist, turn.revealedAt !== null)) return turn;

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
  gameMode: GameMode,
  finalTwist: FinalTwistId | null,
): DisarmResult => {
  const purchase = buyDisarm({
    balance,
    round: turn.round,
    gameMode,
    hasDisarmed: turn.disarmedBombIndex !== null,
    bombCount: turn.bombWords.length,
    finalTwist,
    isRevealed: turn.revealedAt !== null,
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
 * Истёк дедлайн мин — ход идёт дальше сам: в HARDCORE незаполненные поля
 * так и остаются пустыми (MINE-03). Если время ещё есть, ход возвращается как
 * есть.
 *
 * Подготовка объясняющего сюда **не** входит: с версии правил 1.13 её ноль
 * ничего не переводит, а только запирает слово (§6 экран 2, EXPL-04). Дальше
 * ход уводит кнопка, и «истёк ли таймер» остаётся вопросом к `isExpired`,
 * а не событием, меняющим состояние.
 */
export const advanceIfExpired = (
  turn: TurnInState<'MINE_SETUP'>,
  gameMode: GameMode,
  now: number,
): Turn => {
  // Таймер мин подвохи не трогают: «Полвремени» — про темп хода, а не про мины.
  if (!isExpired(turn, gameMode, null, now)) return turn;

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
  /** §10 п.6: подвох партии — «Полвремени» меняет дедлайн финального хода. */
  finalTwist: FinalTwistId | null;
  explainingBalanceAtStart: number;
};

/** Ход после события и начисление, которое это событие принесло. */
export type TurnEvent = {
  turn: Turn;
  score: TurnScore;
};

const NO_SCORE: TurnScore = { explainingDelta: 0, miningDelta: 0 };

/** §8, EASY: баланс объясняющей команды после `hits` подрывов. */
const balanceAfterHits = (startBalance: number, hits: number): number =>
  Math.max(0, startBalance - hits * GameConfig.easyBombPenaltyPoints);

/** §8, EASY: суммарное начисление за все подрывы хода. */
const easyHitsScore = (hits: number, startBalance: number, isFinalRound: boolean): TurnScore => ({
  explainingDelta: balanceAfterHits(startBalance, hits) - startBalance,
  miningDelta: hits * bombHitPoints(isFinalRound),
});

/**
 * §2, §12 (правила 1.27): лимит неверных ответов — свойство хода, а не
 * режима. Он есть в HARDCORE всегда, а в NORMAL — под пакостью «Ответ по
 * слову». null — ход ответы не считает: ни слова «Ответ», ни кнопки «Мимо».
 */
export const answersLimit = (
  activePrank: ActivePrank | null,
  gameMode: GameMode,
): number | null => {
  const modeLimit = GameConfig.modes[gameMode].answersPerTurn;

  if (modeLimit !== null) return modeLimit;
  if (activePrank?.prank.id === 'ANSWER_CALL') return GameConfig.prankParams.answerCallAnswers;

  return null;
};

/**
 * JUDGE-14: под «Тремя попытками» ход стартует с уже сгоревшими попытками —
 * судья видит пять лапок, из них две зачёркнуты — ещё до «Старта». Иначе с нуля.
 */
export const wrongAnswersAtStart = (
  activePrank: ActivePrank | null,
  gameMode: GameMode,
): number => {
  const limit = answersLimit(activePrank, gameMode);

  if (limit === null || activePrank?.prank.id !== 'THREE_GUESSES') return 0;

  return Math.max(0, limit - GameConfig.prankParams.threeGuessesLeft);
};

/** §6 экран 3: «Старт» — с этого момента идёт таймер темпа. */
export const startTurn = (
  turn: TurnInState<'JUDGE_SETUP'>,
  now: number,
  gameMode: GameMode,
): TurnInState<'RUNNING'> => ({
  ...turn,
  state: 'RUNNING',
  startedAt: now,
  hitBombWords: [],
  wrongAnswers: wrongAnswersAtStart(turn.activePrank, gameMode),
});

/**
 * §8: начисление за весь ход — подрывы EASY плюс завершающее событие.
 * Одна функция на завершение хода и на исправление итога (правила 1.24):
 * исправленный ход обязан считаться так, будто он так и кончился.
 */
const scoreWholeTurn = (
  outcome: TurnOutcome,
  hits: number,
  tempo: Tempo,
  { gameMode, isFinalRound, explainingBalanceAtStart }: TurnContext,
): { total: TurnScore; endScore: TurnScore } => {
  const endScore = scoreTurnEnd({ gameMode, outcome, tempo, isFinalRound });

  // Подрывы начисляются отдельно только в EASY: в остальных режимах подрыв
  // и есть завершающее событие, его уже посчитал scoreTurnEnd (§8).
  const hitsScore = GameConfig.modes[gameMode].bombEndsTurn
    ? NO_SCORE
    : easyHitsScore(hits, explainingBalanceAtStart, isFinalRound);

  return {
    total: {
      explainingDelta: hitsScore.explainingDelta + endScore.explainingDelta,
      miningDelta: hitsScore.miningDelta + endScore.miningDelta,
    },
    endScore,
  };
};

/** Собирает итог хода: подрывы EASY плюс начисление за завершающее событие. */
const finishTurn = (
  turn: TurnInState<'RUNNING'>,
  outcome: TurnOutcome,
  context: TurnContext,
): TurnEvent => {
  const { total, endScore } = scoreWholeTurn(
    outcome,
    turn.hitBombWords.length,
    turn.tempo,
    context,
  );

  return {
    turn: {
      ...turn,
      state: 'RESULT',
      outcome,
      pointsExplaining: total.explainingDelta,
      pointsMining: total.miningDelta,
      isCorrected: false,
    },
    score: endScore,
  };
};

/**
 * §6 экран 3: судья коснулся мины.
 *
 * EASY — мина гаснет, ход продолжается (JUDGE-04); остальные режимы —
 * ход завершается немедленно (JUDGE-03). Повторное касание погашенной
 * мины и касание неизвестного слова ничего не меняют (§12).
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

  return { turn: hitTurn, score: scoreBombHit(balanceNow, context.isFinalRound) };
};

/** §6 экран 3: «Угадали!» — слово засчитано даже после подрывов в EASY. */
export const guessWord = (turn: TurnInState<'RUNNING'>, context: TurnContext): TurnEvent =>
  finishTurn(turn, 'GUESSED', context);

/**
 * §6 экран 3, JUDGE-09/10 (правила 1.25): судья отметил неверный ответ —
 * догадку после слова «Ответ», не совпавшую со словом. Последний по счёту
 * (`answersLimit`) заканчивает ход исходом ANSWERS_OUT. В ходу без лимита
 * ответов событие ничего не меняет: там нет ни слова «Ответ», ни кнопки.
 */
export const markWrongAnswer = (turn: TurnInState<'RUNNING'>, context: TurnContext): TurnEvent => {
  const limit = answersLimit(turn.activePrank, context.gameMode);

  if (limit === null) return { turn, score: NO_SCORE };

  const marked: TurnInState<'RUNNING'> = { ...turn, wrongAnswers: turn.wrongAnswers + 1 };

  if (marked.wrongAnswers >= limit) return finishTurn(marked, 'ANSWERS_OUT', context);

  return { turn: marked, score: NO_SCORE };
};

/** §6 экран 3: «Время вышло» — ручная фиксация досрочно. */
export const timeoutTurn = (turn: TurnInState<'RUNNING'>, context: TurnContext): TurnEvent =>
  finishTurn(turn, 'TIMEOUT', context);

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
  if (!isExpired(turn, context.gameMode, context.finalTwist, now)) return { turn, score: NO_SCORE };

  return finishTurn(turn, 'TIMEOUT', context);
};

// ─── Исправление итога (§6 экран 4, правила 1.24) ────────────────────────

/** Почему исправление не принимается: порядок причин — порядок подписей кнопки. */
export type CorrectionError = 'NOT_ALLOWED' | 'NO_MINE_CHOSEN' | 'UNCHANGED';

export type CorrectionResult =
  { isAllowed: true; turn: FinishedTurn } | { isAllowed: false; error: CorrectionError };

const ENDINGS: readonly TurnOutcome[] = ['GUESSED', 'TIMEOUT'];

/**
 * Какими исходами ход может кончиться в этом режиме — в том же порядке, что в
 * окне. Подрыв — только где он завершает ход и только если есть живая мина:
 * иначе кнопка вечно просила бы «Выберите мину» из пустого списка.
 */
export const correctionOutcomes = (
  turn: FinishedTurn,
  gameMode: GameMode,
): readonly TurnOutcome[] => {
  const hasLiveMine = activeBombWords(turn.bombWords, turn.disarmedBombIndex).length > 0;

  const { bombEndsTurn } = GameConfig.modes[gameMode];
  const blast: readonly TurnOutcome[] = bombEndsTurn && hasLiveMine ? ['BOMB_HIT'] : [];
  // SCORE-14: исход «попытки кончились» бывает только в ходу, где ответы считают.
  const answersOut: readonly TurnOutcome[] =
    answersLimit(turn.activePrank, gameMode) === null ? [] : ['ANSWERS_OUT'];

  return [...ENDINGS, ...blast, ...answersOut];
};

/**
 * Выбор исхода в окне. В NORMAL/HARDCORE подрывы принадлежат исходу: уходя
 * с подрыва, мина сбрасывается, а возвращаясь к нему — вспоминается прежняя
 * из итога хода. В EASY подрывы — отдельный выбор, исход их не трогает.
 */
export const chooseCorrectionOutcome = (
  turn: FinishedTurn,
  correction: ResultCorrection,
  outcome: TurnOutcome,
  gameMode: GameMode,
): ResultCorrection => {
  if (!GameConfig.modes[gameMode].bombEndsTurn) return { ...correction, outcome };

  const hitBombWords =
    outcome === 'BOMB_HIT' && turn.outcome === 'BOMB_HIT' ? turn.hitBombWords : [];

  return { outcome, hitBombWords };
};

/** Как в окне выбираются мины: одна для подрыва, любые в EASY или никак. */
export type CorrectionMinePick = 'SINGLE' | 'MULTIPLE' | 'NONE';

export const correctionMinePick = (
  turn: FinishedTurn,
  correction: ResultCorrection,
  gameMode: GameMode,
): CorrectionMinePick => {
  if (activeBombWords(turn.bombWords, turn.disarmedBombIndex).length === 0) return 'NONE';
  if (!GameConfig.modes[gameMode].bombEndsTurn) return 'MULTIPLE';

  return correction.outcome === 'BOMB_HIT' ? 'SINGLE' : 'NONE';
};

/**
 * Касание мины в окне: в NORMAL/HARDCORE выбирается одна (ход кончается
 * первым подрывом), в EASY каждая отмечается и снимается независимо.
 */
export const toggleCorrectionMine = (
  correction: ResultCorrection,
  bombWord: string,
  gameMode: GameMode,
): ResultCorrection => {
  if (GameConfig.modes[gameMode].bombEndsTurn) {
    return { ...correction, hitBombWords: [bombWord] };
  }

  const isHit = correction.hitBombWords.includes(bombWord);

  return {
    ...correction,
    hitBombWords: isHit
      ? correction.hitBombWords.filter((word) => word !== bombWord)
      : [...correction.hitBombWords, bombWord],
  };
};

/** С чего окно исправления начинается: нынешний итог хода. */
export const currentCorrection = (turn: FinishedTurn): ResultCorrection => ({
  outcome: turn.outcome,
  hitBombWords: turn.hitBombWords,
});

const isSameSet = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && left.every((word) => right.includes(word));

/**
 * §12: исправленный итог подчиняется тем же правилам, что и настоящий —
 * одно завершающее событие, в NORMAL/HARDCORE подрыв ровно на одной мине,
 * в EASY каждая живая мина не больше раза, снятая не срабатывает.
 */
export const correctionError = (
  turn: FinishedTurn,
  correction: ResultCorrection,
  gameMode: GameMode,
): CorrectionError | null => {
  const { outcome, hitBombWords } = correction;
  const liveMines = activeBombWords(turn.bombWords, turn.disarmedBombIndex);
  const hasUnknownHit = hitBombWords.some((word) => !liveMines.includes(word));
  const hasRepeatedHit = new Set(hitBombWords).size !== hitBombWords.length;

  if (!correctionOutcomes(turn, gameMode).includes(outcome) || hasUnknownHit || hasRepeatedHit) {
    return 'NOT_ALLOWED';
  }

  if (GameConfig.modes[gameMode].bombEndsTurn) {
    const expectedHits = outcome === 'BOMB_HIT' ? 1 : 0;

    if (outcome === 'BOMB_HIT' && hitBombWords.length === 0) return 'NO_MINE_CHOSEN';
    if (hitBombWords.length !== expectedHits) return 'NOT_ALLOWED';
  }

  const isUnchanged = outcome === turn.outcome && isSameSet(hitBombWords, turn.hitBombWords);

  return isUnchanged ? 'UNCHANGED' : null;
};

/**
 * §6 экран 4, SCORE-08…12: ход собирается заново из исправленного исхода и
 * подрывов, очки — по §8 той же функцией, что при завершении. Балансы не
 * трогаются: к ним ход прибавит `applyTurnResult` по «Дальше».
 */
export const correctTurnResult = (
  turn: FinishedTurn,
  correction: ResultCorrection,
  context: TurnContext,
): CorrectionResult => {
  const error = correctionError(turn, correction, context.gameMode);

  if (error !== null) return { isAllowed: false, error };

  const { total } = scoreWholeTurn(
    correction.outcome,
    correction.hitBombWords.length,
    turn.tempo,
    context,
  );

  return {
    isAllowed: true,
    turn: {
      ...turn,
      outcome: correction.outcome,
      hitBombWords: correction.hitBombWords,
      pointsExplaining: total.explainingDelta,
      pointsMining: total.miningDelta,
      isCorrected: true,
    },
  };
};
