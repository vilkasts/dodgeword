/**
 * Структура партии (§5): раунды, роли, очередь объясняющих, применение итога
 * хода к балансам.
 *
 * Модуль решает, **чья** очередь и **что** открыто в этом раунде; какое слово
 * загадать — дело word-selection.ts (§14), поэтому наружу отдаётся план хода,
 * а не готовый Turn.
 *
 * Проверено одноразовым скриптом (ROUND-01): раскрытие правил по раундам —
 * р1 → null, р2 → TEMPO, р3 → SHOP, р4 → DISARM, р5 → ничего (правила 1.30); первым ходом
 * раунда считается момент, пока в rounds[N].turns пусто (в том числе когда
 * записи о раунде ещё нет).
 *
 * `nextStage` сверен скриптом на партии целиком (6.7.1.1, 2026-09-24):
 *   ROUND-03/04  р1 FIRST№1 → SECOND№1 → р2 FIRST№2 → SECOND№2 → … → р4 SECOND№2
 *   FINAL-01     после последнего хода р4 — FINAL_CHOICE; выбрана SECOND →
 *                р5 SECOND№1 → FIRST№1
 *   FINAL-07     финал 4+3 : 4+0 → FINISHED, победа FIRST
 *   BLITZ-01     финал 4+2 : 4+2 → BLITZ
 *   SETUP-04     первый ход партии — команда монетки
 *
 * Блиц при близком счёте (правила 1.28) сверен скриптом (7.0.2.4, 2026-09-25);
 * Киты — FIRST, Совы — SECOND, счёт «Киты : Совы»:
 *   BLITZ-08     21 : 5, 16 : 10, 14 : 20 → сразу конец, победа лидера
 *   BLITZ-07     20 : 15 → блиц, первыми Киты; 1 и 7 → 21 : 22, победа Сов
 *   BLITZ-05     12 : 12 → блиц (первые — монеткой); 6 и 4 → 18 : 16, Киты
 *   BLITZ-06     17 : 15, блиц 3 и 5 → 20 : 20 → вторая серия (монетка);
 *                2 и 2 → FRIENDSHIP_WIN, счёт вечера 2 : 1 → 3 : 2
 *   FINAL-07     18 : 11 → победа Китов, +1 только им
 *   §12          третья серия и блиц при разрыве 6 — нарушения
 */

import { GameConfig, MS_IN_SECOND } from './config';
import { discardFinalTwist, drawFinalTwist, isFinalRound, twistExtraMines } from './final';
import { createPrankOffer, returnPrankOfferToDecks } from './shop';
import type {
  BlitzRound,
  BlitzTurn,
  ByTeam,
  FinalTwistId,
  PrankDecks,
  FinishedTurn,
  Game,
  GameMode,
  GameResult,
  Round,
  Session,
  Team,
  TeamGameState,
  TeamId,
  Turn,
} from './types';
import type { TurnContext } from './turn-machine';

const TEAMS_PER_ROUND = 2;
const FIRST_ROUND = 1;
/** Орёл и решка равновероятны: random() в [0, 1). */
const COIN_HALF = 0.5;

/**
 * Монетка (§4 п.4, §10 п.1, §11): одна на все жребии партии — кто ходит
 * первым, кто выбирает порядок финала при полном равенстве, кто открывает блиц.
 */
export const coinFlip = (random: () => number): TeamId =>
  random() < COIN_HALF ? 'FIRST' : 'SECOND';

/**
 * §5: норма мин раунда в режиме партии (в EASY меньше — правила 1.27); за
 * пределами таблицы берётся последняя строка.
 */
export const minesForRound = (
  round: number,
  gameMode: GameMode,
  finalTwist: FinalTwistId | null,
): number => {
  const { minesPerRound } = GameConfig.modes[gameMode];
  const index = Math.min(Math.max(round, FIRST_ROUND), minesPerRound.length) - 1;
  const norm = minesPerRound[index] ?? minesPerRound[minesPerRound.length - 1] ?? 0;

  // §10 п.6: «Мин +2» — часть нормы финала, а не докупка.
  return norm + twistExtraMines(round, finalTwist);
};

export type BombWordCountInput = {
  round: number;
  gameMode: GameMode;
  /** §10 п.6: подвох партии; «Мин +2» меняет норму финала. */
  finalTwist: FinalTwistId | null;
  extraMines: number;
  isDisarmed: boolean;
};

/** §12, INV-03: норма раунда + докупленные − снятая разминированием. */
export const bombWordCount = ({
  round,
  gameMode,
  finalTwist,
  extraMines,
  isDisarmed,
}: BombWordCountInput): number =>
  minesForRound(round, gameMode, finalTwist) + extraMines - (isDisarmed ? 1 : 0);

/** §5: что открывается в этом раунде; null — ничего нового (раунд 1). */
export type RoundUnlock = 'TEMPO' | 'SHOP' | 'DISARM';

/**
 * §5, ROUND-01/05: что нового в этом раунде — для подсказки «Новое в этом
 * раунде». Список, а не одно значение: открываться в одном раунде может не
 * один слой. Пустой — баннера нет (в HARDCORE — до финала, правила 1.26).
 */
export const roundUnlocks = (round: number, gameMode: GameMode): readonly RoundUnlock[] => {
  // Правила 1.30: финал открывается не баннером, а экраном входа (§10 п.1).
  if (round === GameConfig.roundsTotal) return [];
  // Правила 1.26: HARDCORE рассказывает о себе одним окном перед первым
  // ходом, баннеров раундов у него нет.
  if (GameConfig.modes[gameMode].hasModeIntro) return [];

  const { tempo, shop, disarm } = GameConfig.modes[gameMode].unlocksAtRound;
  const opened: readonly [RoundUnlock, number][] = [
    ['TEMPO', tempo],
    ['SHOP', shop],
    ['DISARM', disarm],
  ];

  return opened.filter(([, at]) => at === round).map(([unlock]) => unlock);
};

export type CreateGameInput = {
  gameMode: Game['gameMode'];
  wordPackId: string;
  /** §4 п.4: кто ходит первым — результат монетки. */
  firstTeam: TeamId;
  decks: PrankDecks;
  random: () => number;
};

export type CreatedGame = {
  game: Game;
  /** Колоды общие для вечера: витрины обеих команд уже вынуты из них. */
  decks: PrankDecks;
};

const emptyTeamState = (prankOffer: TeamGameState['prankOffer']): TeamGameState => ({
  balance: 0,
  bombHitsSuffered: 0,
  prankOffer,
  usedPrankTiers: [],
  nextExplainerIndex: 0,
});

/**
 * §4 п.5: оба баланса ноль. Витрины обеих команд создаются сразу, хотя магазин
 * откроется только в 3-м раунде: тип витрины требует карту в каждом слоте
 * режима, и держать её «пустой» до раунда 3 значило бы усложнить всё ради двух
 * раундов. Раздача знает режим: карты чужого режима в витрину не идут (§9).
 */
export const createGame = ({
  gameMode,
  wordPackId,
  firstTeam,
  decks,
  random,
}: CreateGameInput): CreatedGame => {
  const first = createPrankOffer(decks, gameMode, random);
  const second = createPrankOffer(first.decks, gameMode, random);

  return {
    game: {
      gameMode,
      wordPackId,
      stage: 'ROUND',
      round: FIRST_ROUND,
      firstTeam,
      teamStates: {
        FIRST: emptyTeamState(first.offer),
        SECOND: emptyTeamState(second.offer),
      },
      currentTurn: null,
      rounds: [],
      finalChooser: null,
      finalFirstTeam: null,
      finalTwist: null,
      blitzRounds: [],
      result: null,
      pausedAt: null,
    },
    decks: second.decks,
  };
};

export const otherTeam = (team: TeamId): TeamId => (team === 'FIRST' ? 'SECOND' : 'FIRST');

/** §4: номер игрока, чья очередь объяснять в этой команде. */
export const explainerFor = (team: Team, state: TeamGameState): number => {
  const index = state.nextExplainerIndex % team.players.length;

  return team.players[index]?.number ?? 0;
};

/** Ходы, уже сыгранные в текущем раунде. */
const currentRoundTurns = (game: Game): readonly FinishedTurn[] =>
  game.rounds.find((round) => round.number === game.round)?.turns ?? [];

/**
 * §5, ROUND-01: идёт ли первый ход раунда — момент, перед которым
 * показывается подсказка «Новое в этом раунде».
 */
export const isFirstTurnOfRound = (game: Game): boolean => currentRoundTurns(game).length === 0;

export type NextTurnPlan = {
  round: number;
  explainingTeam: TeamId;
  miningTeam: TeamId;
  explainer: number;
  isFinalRound: boolean;
};

/**
 * §5, ROUND-04: кто ходит следующим. Порядок внутри раунда — как в первом,
 * кроме финала, где первого выбирает отстающая команда (§10, 2.7.2).
 * null — все раунды сыграны.
 */
export const planNextTurn = (game: Game, teams: ByTeam<Team>): NextTurnPlan | null => {
  if (game.round > GameConfig.roundsTotal) return null;

  const played = currentRoundTurns(game);

  if (played.length >= TEAMS_PER_ROUND) return null;

  const opensRound = isFinalRound(game.round)
    ? (game.finalFirstTeam ?? game.firstTeam)
    : game.firstTeam;
  const explainingTeam = played.length === 0 ? opensRound : otherTeam(opensRound);

  return {
    round: game.round,
    explainingTeam,
    miningTeam: otherTeam(explainingTeam),
    explainer: explainerFor(teams[explainingTeam], game.teamStates[explainingTeam]),
    isFinalRound: isFinalRound(game.round),
  };
};

/**
 * §12: баланс никогда не уходит ниже нуля. Экран итогов показывает им
 * «стало» до «Дальше» — тем же расчётом, что `applyTurnResult` потом применит.
 */
export const balanceAfterDelta = (balance: number, delta: number): number =>
  Math.max(0, balance + delta);

/**
 * §8: что нужно правилам, чтобы посчитать итог хода. Одна функция на store и
 * на экран итогов: превью исправления (правила 1.24) обязано считать от того
 * же входа, что и само исправление (ARCHITECTURE §9.3).
 */
export const turnContext = (game: Game, turn: Turn): TurnContext => ({
  gameMode: game.gameMode,
  isFinalRound: isFinalRound(turn.round),
  // Баланс не меняется в течение хода, поэтому «на начало хода» — это он и есть.
  explainingBalanceAtStart: game.teamStates[turn.explainingTeam].balance,
});

const withTurn = (
  rounds: readonly Round[],
  round: number,
  turn: FinishedTurn,
): readonly Round[] => {
  const isKnownRound = rounds.some((item) => item.number === round);

  if (!isKnownRound) return [...rounds, { number: round, turns: [turn] }];

  return rounds.map((item) =>
    item.number === round ? { ...item, turns: [...item.turns, turn] } : item,
  );
};

/**
 * Итог хода применяется к партии: балансы, счётчик подрывов (§10 п.1 —
 * тай-брейк перед финалом), запись хода в раунд и сдвиг очереди объясняющих.
 */
export const applyTurnResult = (game: Game, turn: FinishedTurn): Game => {
  const explaining = game.teamStates[turn.explainingTeam];
  const mining = game.teamStates[turn.miningTeam];

  const rounds = withTurn(game.rounds, turn.round, turn);
  const isRoundOver =
    (rounds.find((round) => round.number === turn.round)?.turns.length ?? 0) >= TEAMS_PER_ROUND;

  return {
    ...game,
    rounds,
    round: isRoundOver ? game.round + 1 : game.round,
    currentTurn: null,
    teamStates: {
      ...game.teamStates,
      [turn.explainingTeam]: {
        ...explaining,
        balance: balanceAfterDelta(explaining.balance, turn.pointsExplaining),
        bombHitsSuffered: explaining.bombHitsSuffered + turn.hitBombWords.length,
        // §4: следующий ход этой команды объясняет следующий игрок по кругу.
        nextExplainerIndex: explaining.nextExplainerIndex + 1,
      },
      [turn.miningTeam]: {
        ...mining,
        balance: balanceAfterDelta(mining.balance, turn.pointsMining),
      },
    },
  };
};

// ─── «Финал» (§10) ────────────────────────────────────────────────────────

/**
 * §10 п.1, FINAL-01/02: кто выбирает, какая команда объясняет в финале первой.
 * Отстающая по очкам; при равном счёте — с меньшим числом подрывов;
 * при полном равенстве решает монетка (`random` аргументом).
 */
export const finalChooser = (game: Game, random: () => number): TeamId => {
  const first = game.teamStates.FIRST;
  const second = game.teamStates.SECOND;

  if (first.balance !== second.balance) {
    return first.balance < second.balance ? 'FIRST' : 'SECOND';
  }

  if (first.bombHitsSuffered !== second.bombHitsSuffered) {
    return first.bombHitsSuffered < second.bombHitsSuffered ? 'FIRST' : 'SECOND';
  }

  return coinFlip(random);
};

/**
 * §10 п.1: выбор зафиксирован — финал открывает названная команда.
 * Порядок ходов финала отличается от остальных раундов только этим.
 */
export const setFinalOrder = (game: Game, explainingFirst: TeamId): Game => ({
  ...game,
  stage: 'FINAL',
  finalFirstTeam: explainingFirst,
});

// ─── Блиц и итог партии (§11, §14) ───────────────────────────────────────

/** §11: блиц-ход начинается, когда объясняющий нажал «Начали». */
export const startBlitzTurn = (team: TeamId, explainer: number, now: number): BlitzTurn => ({
  team,
  explainer,
  startedAt: now,
  shownWords: [],
  guessedWords: [],
});

/** §11: следующее слово. Пропущенное сгорает — оно остаётся в показанных. */
export const showBlitzWord = (turn: BlitzTurn, word: string): BlitzTurn => ({
  ...turn,
  shownWords: [...turn.shownWords, word],
});

/** §11: «Угадали» — засчитывается текущее (последнее показанное) слово. */
export const guessBlitzWord = (turn: BlitzTurn): BlitzTurn => {
  const current = turn.shownWords[turn.shownWords.length - 1];

  if (current === undefined || turn.guessedWords.includes(current)) return turn;

  return { ...turn, guessedWords: [...turn.guessedWords, current] };
};

/** §11, BLITZ-03: по blitzWordPoints за угаданное слово. */
export const blitzScore = (turn: BlitzTurn): number =>
  turn.guessedWords.length * GameConfig.blitzWordPoints;

/** §11: дедлайн блиц-хода; null — ход ещё не начат. */
export const blitzDeadlineAt = (turn: BlitzTurn): number | null =>
  turn.startedAt === null ? null : turn.startedAt + GameConfig.blitzDurationSec * MS_IN_SECOND;

/** §11, BLITZ-04: ход кончается по таймеру или после последнего слова лимита. */
export const isBlitzTurnOver = (turn: BlitzTurn, now: number): boolean => {
  const deadlineAt = blitzDeadlineAt(turn);
  const isTimeUp = deadlineAt !== null && now >= deadlineAt;

  return isTimeUp || turn.shownWords.length >= GameConfig.blitzWordsMax;
};

/** Лидер по балансу партии; null — поровну. */
const leaderOf = (game: Game): TeamId | null => {
  const first = game.teamStates.FIRST.balance;
  const second = game.teamStates.SECOND.balance;

  if (first === second) return null;

  return first > second ? 'FIRST' : 'SECOND';
};

/** Серия блица сыграна, когда в ней по ходу у обеих команд (§11). */
const isBlitzRoundComplete = (round: BlitzRound): boolean => round.turns.length >= TEAMS_PER_ROUND;

/**
 * §11 (правила 1.28): законченный блиц-ход — в текущую серию, а его очки — сразу
 * в баланс партии, как у обычного хода `applyTurnResult`. Поэтому баланс всегда
 * и есть счёт партии, и серия «сыграна», как только в ней два хода: отдельного
 * события «закрыть серию», которое можно пропустить, нет.
 */
export const applyBlitzTurn = (game: Game, turn: BlitzTurn): Game => {
  const last = game.blitzRounds[game.blitzRounds.length - 1];
  const isNewRound = last === undefined || isBlitzRoundComplete(last);
  const blitzRounds = isNewRound
    ? [...game.blitzRounds, { number: game.blitzRounds.length + 1, turns: [turn] }]
    : game.blitzRounds.map((round) =>
        round === last ? { ...round, turns: [...round.turns, turn] } : round,
      );
  const state = game.teamStates[turn.team];

  return {
    ...game,
    blitzRounds,
    teamStates: {
      ...game.teamStates,
      [turn.team]: { ...state, balance: state.balance + blitzScore(turn) },
    },
  };
};

/**
 * §11, BLITZ-01/07: первыми объясняют лидеры — отстающие видят, сколько надо
 * набрать. Поровну (ничья после финала или вторая серия) — монетка.
 */
export const blitzFirstTeam = (game: Game, random: () => number): TeamId =>
  leaderOf(game) ?? coinFlip(random);

/**
 * §11, §12 (правила 1.28): итог партии после финала. null — нужен блиц: первая
 * серия, если разрыв не больше `blitzMaxGap`; следующая, если после серии
 * поровну; или текущая ещё не сыграна. Очки блица уже в балансах
 * (`applyBlitzTurn`), поэтому победителя решает счёт партии, а не счёт серии.
 */
export const resolveGame = (game: Game): GameResult | null => {
  const series = game.blitzRounds;
  const last = series[series.length - 1];

  if (last !== undefined && !isBlitzRoundComplete(last)) return null;

  const leader = leaderOf(game);

  if (last === undefined) {
    const gap = Math.abs(game.teamStates.FIRST.balance - game.teamStates.SECOND.balance);

    // BLITZ-08: разрыв больше порога — шанса нет, блиц был бы формальностью.
    return gap > GameConfig.blitzMaxGap ? leader : null;
  }

  if (leader !== null) return leader;

  // §11: больше двух серий не бывает — дальше «Победила дружба» (BLITZ-06).
  return series.length >= GameConfig.blitzMaxSeries ? 'FRIENDSHIP_WIN' : null;
};

/** Что идёт после хода: следующий ход, выбор порядка финала, блиц или конец партии. */
export type NextStage =
  | { kind: 'NEXT_TURN'; plan: NextTurnPlan }
  | { kind: 'FINAL_CHOICE' }
  | { kind: 'BLITZ' }
  | { kind: 'FINISHED'; result: GameResult };

/**
 * §5, §10 п.1, §11: что после этого хода — по партии, к которой итог хода
 * **уже применён** (`applyTurnResult`). Одна развилка на store (`continueAfter`)
 * и на экран итогов, который подписывает кнопку заранее: экран обязан считать
 * от того же входа, что и store (ARCHITECTURE §9.3), иначе раунд выглядит на
 * ход короче и кнопка называет команду, которая только что объясняла.
 */
export const nextStage = (game: Game, teams: ByTeam<Team>): NextStage => {
  if (game.round > GameConfig.roundsTotal) {
    const result = resolveGame(game);

    return result === null ? { kind: 'BLITZ' } : { kind: 'FINISHED', result };
  }

  // Финал открывается выбором порядка (§10 п.1) — до него плана хода нет.
  if (isFinalRound(game.round) && game.finalFirstTeam === null) return { kind: 'FINAL_CHOICE' };

  const plan = planNextTurn(game, teams);

  // Внутри сыгранного раунда `applyTurnResult` уже перевёл партию дальше,
  // поэтому план есть всегда; пустой — нарушение правил, а не развилка.
  if (plan === null) throw new Error('nextStage: раунд сыгран, но номер раунда не сдвинут');

  return { kind: 'NEXT_TURN', plan };
};

export const finishGame = (game: Game, result: GameResult): Game => ({
  ...game,
  stage: 'FINISHED',
  result,
});

/**
 * §14, FINAL-07: партия закрыта — счёт вечера растёт у победителя (ничья его
 * не двигает, §11), а карты витрин возвращаются в колоды вечера, иначе за
 * несколько партий категории опустеют (см. returnPrankOfferToDecks).
 */
export const applyGameToSession = (session: Session, game: Game): Session => {
  const decks = returnGameCards(session, game);

  return {
    ...session,
    ...decks,
    game,
    wins: winsAfter(session.wins, game.result),
  };
};

/**
 * §14 (правила 1.28): победа — +1 победителю; «Победила дружба» — +1 обеим,
 * ничья зовёт сыграть ещё, а не гасит вечер (EVENING, BLITZ-06). Недоигранная
 * партия счёт не двигает.
 */
const winsAfter = (wins: ByTeam<number>, result: GameResult | null): ByTeam<number> => {
  if (result === null) return wins;
  if (result === 'FRIENDSHIP_WIN') return { FIRST: wins.FIRST + 1, SECOND: wins.SECOND + 1 };

  return { ...wins, [result]: wins[result] + 1 };
};

/**
 * §9, §10 п.6: карты партии возвращаются в колоды вечера — витрины обеих команд
 * и подвох финала. Без этого за несколько партий колоды опустели бы (INV-11).
 */
const returnGameCards = (
  session: Session,
  game: Game,
): Pick<Session, 'prankDecks' | 'finalTwistDeck'> => {
  const withFirst = returnPrankOfferToDecks(game.teamStates.FIRST.prankOffer, session.prankDecks);

  return {
    prankDecks: returnPrankOfferToDecks(game.teamStates.SECOND.prankOffer, withFirst),
    finalTwistDeck:
      game.finalTwist === null
        ? session.finalTwistDeck
        : discardFinalTwist(session.finalTwistDeck, game.finalTwist),
  };
};

/**
 * «Завершить партию» (правила 1.23): брошенная партия тоже отдаёт карты, иначе
 * вытянутый подвох и витрины пропали бы из вечера до его конца (INV-11).
 * Законченная свои карты уже вернула (`applyGameToSession`) — второй возврат
 * положил бы их в отбой дважды.
 */
export const abandonGame = (session: Session): Session => {
  const { game } = session;

  if (game === null) return session;
  if (game.stage === 'FINISHED') return { ...session, game: null };

  return { ...session, ...returnGameCards(session, game), game: null };
};

/**
 * §10 п.1 и п.6, FINAL-01/08: вход в финал — стадия FINAL, кто выбирает порядок
 * и подвох из колоды вечера. Всё тянется один раз: повторный вход (перезапуск
 * на экране выбора) ни карту, ни монетку не бросает заново.
 */
export const openFinal = (session: Session, game: Game, random: () => number): Session => {
  if (game.finalTwist !== null) return { ...session, game: { ...game, stage: 'FINAL' } };

  const { twist, deck } = drawFinalTwist(session.finalTwistDeck, random);

  return {
    ...session,
    finalTwistDeck: deck,
    game: { ...game, stage: 'FINAL', finalTwist: twist, finalChooser: finalChooser(game, random) },
  };
};

/** Почему порядок финала выбирает эта команда — экран говорит это вслух (§10 п.1). */
export type FinalChooserReason = 'BEHIND' | 'FEWER_BOMB_HITS' | 'COIN';

/** §10 п.1, FINAL-01/02: та же лестница, что у `finalChooser`, но ответ — причина. */
export const finalChooserReason = (game: Game): FinalChooserReason => {
  const { FIRST: first, SECOND: second } = game.teamStates;

  if (first.balance !== second.balance) return 'BEHIND';
  if (first.bombHitsSuffered !== second.bombHitsSuffered) return 'FEWER_BOMB_HITS';

  return 'COIN';
};
