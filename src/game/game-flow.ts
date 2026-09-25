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
 *   FINAL-01     после последнего хода р4 — FINAL_ENTRY; «Поехали» → р5 в порядке
 *                партии (правила 1.31, пересверено store 2026-09-25: FIRST → SECOND,
 *                второе касание — SKIPPED)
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
 *
 * Ход блица по сериям (7.2.1, 2026-09-25) — openBlitzSeries → prepareBlitzTurn →
 * beginBlitzTurn → resolveBlitzWord → finishBlitzTurn, счёт «Киты : Совы»:
 *   BLITZ-07     20 : 15 — открывают Киты без монетки, ход ждёт «Начали»,
 *                объясняет следующий по очереди; 1 и 7 → 21 : 22, Совы
 *   BLITZ-05/06  12 : 12 — монетка; 17 : 15 → 20 : 20 → вторая серия с новой
 *                монеткой → снова поровну — FRIENDSHIP_WIN
 *   BLITZ-03/04  10-е слово на экране — ход не кончен, угадано — 10 очков и
 *                конец; пропущенное сгорает; повторное «Начали» не перезапускает
 *   §12          пауза сдвигает идущий ход; после серии открывающий забыт
 */

import { GameConfig, MS_IN_SECOND } from './config';
import { addGameToStats } from './evening-titles';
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
      finalTwist: null,
      blitzRounds: [],
      blitzLead: null,
      currentBlitzTurn: null,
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

  // §5 (правила 1.31): порядок во всех раундах один — финал тоже.
  const opensRound = game.firstTeam;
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
  finalTwist: game.finalTwist,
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

// ─── Блиц и итог партии (§11, §14) ───────────────────────────────────────

/** §11: ход блица команды — ждёт «Начали», таймера и слова ещё нет. */
export const createBlitzTurn = (team: TeamId, explainer: number): BlitzTurn => ({
  team,
  explainer,
  startedAt: null,
  currentWord: null,
  shownWords: [],
  guessedWords: [],
});

/** §11: «Начали» — пошёл таймер, на экране первое слово. Повторное касание ничего не меняет. */
export const beginBlitzTurn = (turn: BlitzTurn, now: number, firstWord: string): BlitzTurn =>
  turn.startedAt !== null ? turn : { ...turn, startedAt: now, currentWord: firstWord };

/** §11, BLITZ-04: решаемое сейчас слово — последнее в лимите хода. */
export const isLastBlitzWord = (turn: BlitzTurn): boolean =>
  turn.shownWords.length + 1 >= GameConfig.blitzWordsMax;

/**
 * §11, BLITZ-03: слово на экране решено — «Угадали» (+очко) или «Пропустить»
 * (сгорает и не возвращается). На экран — следующее; после последнего в
 * лимите — ничего, ход кончен (`isBlitzTurnOver`).
 */
export const resolveBlitzWord = (
  turn: BlitzTurn,
  isGuessed: boolean,
  nextWord: string | null,
): BlitzTurn => {
  const word = turn.currentWord;

  if (word === null) return turn;

  const shownWords = [...turn.shownWords, word];

  return {
    ...turn,
    shownWords,
    guessedWords: isGuessed ? [...turn.guessedWords, word] : turn.guessedWords,
    currentWord: shownWords.length >= GameConfig.blitzWordsMax ? null : nextWord,
  };
};

/** §11, BLITZ-03: по blitzWordPoints за угаданное слово. */
export const blitzScore = (turn: BlitzTurn): number =>
  turn.guessedWords.length * GameConfig.blitzWordPoints;

/** §11: дедлайн блиц-хода; null — ход ещё не начат. */
export const blitzDeadlineAt = (turn: BlitzTurn): number | null =>
  turn.startedAt === null ? null : turn.startedAt + GameConfig.blitzDurationSec * MS_IN_SECOND;

/**
 * §11, BLITZ-04: ход кончается по таймеру или когда решено `blitzWordsMax`
 * слов. Решено, а не показано: 10-е слово на экране ещё можно угадать.
 */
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

/** §11: серия, в которой ещё не сыграли обе команды; null — такой нет. */
const openBlitzRound = (game: Game): BlitzRound | null => {
  const last = game.blitzRounds[game.blitzRounds.length - 1];

  return last !== undefined && !isBlitzRoundComplete(last) ? last : null;
};

/** §11: что на кону у серии блица — экран говорит это в подзаголовке. */
export type BlitzStake =
  { kind: 'TIE' } | { kind: 'GAP'; gap: number; leader: TeamId } | { kind: 'SECOND_SERIES' };

/**
 * §11, BLITZ-01/06/07: разрыв **до** серии — очки уже сыгранных её ходов
 * вычитаются обратно: у второй команды баланс лидеров уже вырос. Вторая серия
 * бывает только после равенства — там свой текст.
 */
export const blitzStake = (game: Game): BlitzStake => {
  if (game.blitzRounds.some(isBlitzRoundComplete)) return { kind: 'SECOND_SERIES' };

  const played = { FIRST: 0, SECOND: 0 };

  for (const turn of openBlitzRound(game)?.turns ?? []) played[turn.team] += blitzScore(turn);

  // Правила 1.34: подзаголовок называет, кто впереди и кто может отыграться.
  const diff =
    game.teamStates.FIRST.balance - played.FIRST - (game.teamStates.SECOND.balance - played.SECOND);

  if (diff === 0) return { kind: 'TIE' };

  return { kind: 'GAP', gap: Math.abs(diff), leader: diff > 0 ? 'FIRST' : 'SECOND' };
};

/**
 * §11, BLITZ-01/06/07: открыть серию — кто открывает, тянется один раз и
 * хранится в партии. Уже открытую не трогает: перезапуск монетку не бросает.
 */
export const openBlitzSeries = (game: Game, random: () => number): Game =>
  game.blitzLead !== null ? game : { ...game, blitzLead: blitzFirstTeam(game, random) };

/**
 * §11: ход следующей команды серии — первой открывающие, второй соперники;
 * объясняет следующий игрок по очереди (`explainerQueue`). Ход уже идёт или
 * серия не открыта — партия не меняется.
 */
export const prepareBlitzTurn = (game: Game, teams: ByTeam<Team>): Game => {
  if (game.currentBlitzTurn !== null || game.blitzLead === null) return game;

  const played = openBlitzRound(game)?.turns.length ?? 0;
  const team = played === 0 ? game.blitzLead : otherTeam(game.blitzLead);

  return {
    ...game,
    currentBlitzTurn: createBlitzTurn(team, explainerFor(teams[team], game.teamStates[team])),
  };
};

/**
 * §11: ход кончен — в серию и в баланс (`applyBlitzTurn`), очередь
 * объясняющих команды сдвигается. Серия сыграна — открывающий забывается:
 * следующую серию (если поровну) откроет новая монетка.
 */
export const finishBlitzTurn = (game: Game): Game => {
  const turn = game.currentBlitzTurn;

  if (turn === null) return game;

  const applied = applyBlitzTurn(
    { ...game, currentBlitzTurn: null },
    { ...turn, currentWord: null },
  );
  const state = applied.teamStates[turn.team];

  return {
    ...applied,
    blitzLead: openBlitzRound(applied) === null ? null : applied.blitzLead,
    teamStates: {
      ...applied.teamStates,
      [turn.team]: { ...state, nextExplainerIndex: state.nextExplainerIndex + 1 },
    },
  };
};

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

/**
 * §11, правила 1.34, BLITZ-09: блиц можно не играть — только до первого хода
 * серии. После него одна команда уже набрала очки, а другая нет: обрыв на
 * половине был бы нечестным.
 *
 * Проверено одноразовым скриптом (2026-09-25): 15 : 17 до серии → можно, итог
 * SECOND, `isBlitzSkipped`; 12 : 12 → FRIENDSHIP_WIN; посреди серии и после
 * «Начали» → нельзя; вторая серия после 20 : 20 → можно, дружба; сыгранный
 * блиц и разрыв > 5 → не отказ; не стадия BLITZ → нельзя.
 */
export const canSkipBlitz = (game: Game): boolean =>
  game.stage === 'BLITZ' &&
  openBlitzRound(game) === null &&
  (game.currentBlitzTurn === null || game.currentBlitzTurn.startedAt === null);

/** Правила 1.34: отказ от блица — побеждает лидер, поровну — «Победила дружба». */
export const skipBlitzResult = (game: Game): GameResult => leaderOf(game) ?? 'FRIENDSHIP_WIN';

export const skipBlitz = (game: Game): Game =>
  finishGame({ ...game, currentBlitzTurn: null, blitzLead: null }, skipBlitzResult(game));

/**
 * Партия кончена отказом от блица: по правилам §11 она бы ещё шла. Выводится,
 * а не хранится — экран итога спрашивает, чем кончилось.
 */
export const isBlitzSkipped = (game: Game): boolean =>
  game.stage === 'FINISHED' && resolveGame(game) === null;

/** Что идёт после хода: следующий ход, выбор порядка финала, блиц или конец партии. */
export type NextStage =
  | { kind: 'NEXT_TURN'; plan: NextTurnPlan }
  | { kind: 'FINAL_ENTRY' }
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
  // §10 п.1, правила 1.30–1.31: финал открывается экраном входа — подвох ещё не вытянут.
  if (isFinalRound(game.round) && game.finalTwist === null) return { kind: 'FINAL_ENTRY' };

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
    eveningStats: addGameToStats(session.eveningStats, game),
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
 * §10 п.1 и п.6, FINAL-01/08: вход в финал — стадия FINAL и подвох из колоды
 * вечера. Тянется один раз: повторный вход (перезапуск на экране входа) карту
 * заново не тянет.
 */
export const openFinal = (session: Session, game: Game, random: () => number): Session => {
  if (game.finalTwist !== null) return { ...session, game: { ...game, stage: 'FINAL' } };

  const { twist, deck } = drawFinalTwist(session.finalTwistDeck, random);

  return {
    ...session,
    finalTwistDeck: deck,
    game: { ...game, stage: 'FINAL', finalTwist: twist },
  };
};
