/**
 * Все числа правил игры (§3, §5, §6, §9, §11) — единственное место, где им
 * разрешено жить. §16 обещает, что баланс поедет после прогонов: число,
 * зашитое в компонент или в логику, при этой правке потеряется.
 *
 * Пометки `⚠` повторяют правила: значение предварительное, проверяется за столом.
 */

import type { GameMode, PrankTier, Tempo } from './types';

/**
 * Базовая длительность хода (§3, темп ×1). Вынесена отдельно, потому что на
 * неё ссылается и ключ turnDurationSec, и таблица темпа — это одно число.
 */
const TURN_DURATION_SEC = 60;

/**
 * §5: раундов в партии. Отдельной константой, потому что от неё зависит не
 * только длина партии, но и потолок состава команды (§4 п.2).
 */
const ROUNDS_TOTAL = 5;

/** §5: раскрытие по одному слою за раунд — EASY и NORMAL. */
const STEPWISE_UNLOCKS = { tempo: 2, shop: 3, disarm: 4 } as const;

/** §5: норма мин по раундам в NORMAL и HARDCORE, индекс = номер раунда минус один. */
const FULL_MINES_PER_ROUND = [3, 4, 5, 6, 7] as const;

/** §6 экран 2: темп задаёт время хода и множитель цены слова. */
export type TempoRule = {
  durationSec: number;
  wordMultiplier: number;
};

/** §5: с какого раунда открывается слой правил. */
export type RoundUnlocks = {
  tempo: number;
  shop: number;
  disarm: number;
};

/** §3.1: чем режим отличается от остальных. */
export type GameModeRule = {
  /** §3.1: таймер ввода мин от раскрытия слова; null — таймера нет (EASY). */
  mineSetupDurationSec: number | null;
  /** §5: норма мин по раундам, индекс = номер раунда минус один (правила 1.27). */
  minesPerRound: readonly number[];
  /** §9: старшая категория пакостей в витрине; в EASY «троек» нет (правила 1.27). */
  maxPrankTier: PrankTier;
  /** В EASY подрыв не завершает ход, а лишь штрафует. */
  bombEndsTurn: boolean;
  /** §5: раскрытие по раундам — в HARDCORE сжато (правила 1.25). */
  unlocksAtRound: RoundUnlocks;
  /** §9: цена разминирования; в HARDCORE дороже — открыто раньше (правила 1.25). */
  disarmPrice: number;
  /**
   * §6 экран 3: неверных ответов на ход; null — режим их не считает. Ход
   * может получить лимит и от пакости «Ответ по слову» (`answersLimit`).
   */
  answersPerTurn: number | null;
  /**
   * §5, правила 1.26: режим представляется одним окном перед первым ходом, а
   * баннеры «Новое в этом раунде» показывает только перед финалом.
   */
  hasModeIntro: boolean;
};

export type GameConfigShape = {
  gameMode: GameMode;
  roundsTotal: number;
  minPlayersPerTeam: number;
  maxPlayersPerTeam: number;
  turnDurationSec: number;
  explainerSetupDurationSec: number;
  wordBasePoints: number;
  maxExtraMines: number;
  prankOfferPerTier: number;
  bombHitReward: number;
  easyBombPenaltyPoints: number;
  finalWordMultiplier: number;
  finalBombMultiplier: number;
  finalTwistMines: number;
  finalTwistTempoFactor: number;
  blitzDurationSec: number;
  blitzWordsMax: number;
  blitzWordPoints: number;
  blitzMaxSeries: number;
  blitzMaxGap: number;
  minBombWordLength: number;
  maxBombWordLength: number;
  extraMinePrice: number;
  tempo: { [T in Tempo]: TempoRule };
  modes: { [M in GameMode]: GameModeRule };
  prankParams: {
    silentStartSec: number;
    threeWordsMaxWords: number;
    forbiddenLetterCount: number;
    twoLettersCount: number;
    answerCallAnswers: number;
    threeGuessesLeft: number;
  };
  modules: {
    openMine: boolean;
    duelMode: boolean;
  };
};

export const GameConfig: GameConfigShape = {
  /** §3.1: режим выбирается на вечер, это значение по умолчанию. */
  gameMode: 'NORMAL',
  /** §3: последний раунд всегда «Финал» (§10). */
  roundsTotal: ROUNDS_TOTAL,
  /** §4 п.2: меньше двух играть не в кого. */
  minPlayersPerTeam: 2,
  /**
   * §4 п.2: потолок состава — это число раундов, а не отдельное число.
   * Команда ходит ровно раз в раунд, поэтому при большем составе последние
   * номера за партию не объяснят ни разу. ⚠ проверить (§16 вопрос 10).
   */
  maxPlayersPerTeam: ROUNDS_TOTAL,
  turnDurationSec: TURN_DURATION_SEC,
  /** §6 экран 2: отсчёт от раскрытия слова. ⚠ проверить: хватает ли 10 с. */
  explainerSetupDurationSec: 10,
  /** §8: цена слова при темпе ×1. */
  wordBasePoints: 1,
  maxExtraMines: 2,
  /** §9: витрина — по одной случайной карте каждой категории. */
  prankOfferPerTier: 1,
  /** §8: очки минирующей команде за сработавшую мину. ⚠ проверить. */
  bombHitReward: 1,
  /** §8: штраф объясняющей команде за подрыв в EASY, баланс не уходит ниже 0. */
  easyBombPenaltyPoints: 1,
  /** §10 п.3: множитель цены слова в финале, стекуется с темпом. ⚠ проверить. */
  finalWordMultiplier: 2,
  /**
   * §10 п.4 (правила 1.28): награда за подрыв в финале — у отстающих два пути
   * догнать, объяснить дорого или хорошо заминировать. Штраф EASY не умножается.
   * ⚠ проверить.
   */
  finalBombMultiplier: 2,
  /**
   * §10 п.6: подвох «Мин +2» — полей сверх нормы финала обеим командам. Это не
   * покупка и в maxExtraMines не входит.
   */
  finalTwistMines: 2,
  /**
   * §10 п.6, правила 1.32: подвох «Полвремени» — множитель длительности темпов
   * финала; округление вверх, поэтому «Молния» 15 → 8 с, а не 7,5. ⚠ проверить.
   */
  finalTwistTempoFactor: 0.5,
  /** §11: блиц. */
  blitzDurationSec: TURN_DURATION_SEC,
  blitzWordsMax: 10,
  blitzWordPoints: 1,
  /** §11: после двух ничейных серий партия объявляется ничьей. */
  blitzMaxSeries: 2,
  /**
   * §11 (правила 1.28): блиц — если после финала разрыв не больше этого (0 — ничья).
   * Половина блица: отстающим надо обойти на 6 слов из 10 — трудно, но реально.
   * ⚠ проверить (§16 вопрос 26).
   */
  blitzMaxGap: 5,
  /** §6 экран 1: ограничение длины мины. */
  minBombWordLength: 2,
  maxBombWordLength: 30,
  /** §9: цена одного дополнительного поля мины. */
  extraMinePrice: 1,

  /** §6 экран 2: время и множитель по темпу. */
  tempo: {
    NORMAL: { durationSec: TURN_DURATION_SEC, wordMultiplier: 1 },
    FAST: { durationSec: 30, wordMultiplier: 2 },
    LIGHTNING: { durationSec: 15, wordMultiplier: 3 },
  },

  /**
   * §3.1: чем режимы отличаются. EASY и NORMAL раскрываются по раундам, по
   * слою за раунд; HARDCORE — для тех, кому обучение не нужно (правила 1.25):
   * темп бесплатный и открыт сразу, магазин и разминирование — со 2-го
   * раунда, и разминирование там дороже, иначе «всё сразу» стало бы
   * «всё дёшево». ⚠ проверить: цена 2 и пять ответов (§16 вопросы 14, 19).
   *
   * Правила 1.27 развели режимы дальше: у NORMAL — таймер мин 90 с, вдвое
   * длиннее хардкорного; EASY — для новичков: мин меньше, разминирование
   * бесплатное, пакостей за 3 очка нет. ⚠ проверить (§16 вопросы 21–22).
   */
  modes: {
    EASY: {
      mineSetupDurationSec: null,
      minesPerRound: [3, 3, 4, 4, 5],
      maxPrankTier: 2,
      bombEndsTurn: false,
      unlocksAtRound: STEPWISE_UNLOCKS,
      disarmPrice: 0,
      answersPerTurn: null,
      hasModeIntro: false,
    },
    NORMAL: {
      mineSetupDurationSec: 90,
      minesPerRound: FULL_MINES_PER_ROUND,
      maxPrankTier: 3,
      bombEndsTurn: true,
      unlocksAtRound: STEPWISE_UNLOCKS,
      disarmPrice: 1,
      answersPerTurn: null,
      hasModeIntro: false,
    },
    HARDCORE: {
      mineSetupDurationSec: 45,
      minesPerRound: FULL_MINES_PER_ROUND,
      maxPrankTier: 3,
      bombEndsTurn: true,
      unlocksAtRound: { tempo: 1, shop: 2, disarm: 2 },
      disarmPrice: 2,
      answersPerTurn: 5,
      hasModeIntro: true,
    },
  },

  /** §9: числовые параметры отдельных пакостей. */
  prankParams: {
    /** SILENT_START: первые секунды хода говорить нельзя. */
    silentStartSec: 10,
    /** THREE_WORDS: длина одной подсказки. */
    threeWordsMaxWords: 3,
    /** FORBIDDEN_LETTER / TWO_LETTERS: сколько букв выбирает покупатель. */
    forbiddenLetterCount: 1,
    twoLettersCount: 2,
    /** ANSWER_CALL (NORMAL): неверных ответов на ход — как у HARDCORE. ⚠ проверить (§16 вопрос 23). */
    answerCallAnswers: 5,
    /** THREE_GUESSES (HARDCORE): сколько попыток остаётся — остальные сгорают до старта. */
    threeGuessesLeft: 3,
  },

  /** §13: необязательные модули выпускаются после прогонов, по умолчанию выключены. */
  modules: {
    openMine: false,
    duelMode: false,
  },
};

/**
 * Единица времени, а не число правил: конфиг хранит длительности в секундах,
 * а отметки времени приходят в миллисекундах (Date.now).
 */
export const MS_IN_SECOND = 1000;
