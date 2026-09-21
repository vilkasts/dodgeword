/**
 * Все числа правил игры (§3, §5, §6, §9, §11) — единственное место, где им
 * разрешено жить. §16 обещает, что баланс поедет после прогонов: число,
 * зашитое в компонент или в логику, при этой правке потеряется.
 *
 * Пометки `⚠` повторяют правила: значение предварительное, проверяется за столом.
 */

import type { GameMode, Tempo } from './types';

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

/** §6 экран 2: темп задаёт время хода и множитель цены слова. */
export type TempoRule = {
  durationSec: number;
  wordMultiplier: number;
};

/** §3.1: чем режим отличается от остальных. */
export type GameModeRule = {
  /** Таймер ввода ловушек есть только в HARDCORE. */
  hasTrapSetupTimer: boolean;
  /** В EASY подрыв не завершает ход, а лишь штрафует. */
  bombEndsTurn: boolean;
};

export type GameConfigShape = {
  gameMode: GameMode;
  roundsTotal: number;
  minPlayersPerTeam: number;
  maxPlayersPerTeam: number;
  turnDurationSec: number;
  explainerSetupDurationSec: number;
  trapSetupDurationSec: number;
  wordBasePoints: number;
  trapsPerRound: readonly number[];
  maxExtraTraps: number;
  curseOfferPerTier: number;
  bombHitReward: number;
  easyBombPenaltyPoints: number;
  finalWordMultiplier: number;
  blitzDurationSec: number;
  blitzWordsMax: number;
  blitzWordPoints: number;
  blitzMaxSeries: number;
  minBombWordLength: number;
  maxBombWordLength: number;
  extraTrapPrice: number;
  disarmPrice: number;
  tempo: { [T in Tempo]: TempoRule };
  modes: { [M in GameMode]: GameModeRule };
  unlocksAtRound: {
    tempo: number;
    shop: number;
    disarm: number;
  };
  curseParams: {
    threeGuessesAttempts: number;
    silentStartSec: number;
    threeWordsMaxWords: number;
    forbiddenLetterCount: number;
    twoLettersCount: number;
  };
  modules: {
    openTrap: boolean;
    duelMode: boolean;
  };
};

export const GameConfig: GameConfigShape = {
  /** §3.1: режим выбирается на вечер, это значение по умолчанию. */
  gameMode: 'NORMAL',
  /** §3: последний раунд всегда финал «Реванш» (§10). */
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
  /** §3: только в HARDCORE; в остальных режимах таймера ловушек нет. */
  trapSetupDurationSec: 45,
  /** §8: цена слова при темпе ×1. */
  wordBasePoints: 1,
  /** §5: норма ловушек по раундам, индекс = номер раунда минус один. */
  trapsPerRound: [3, 4, 5, 6, 7],
  maxExtraTraps: 2,
  /** §9: витрина — по одной случайной карте каждой категории. */
  curseOfferPerTier: 1,
  /** §8: очки ловушечной команде за сработавшую ловушку. ⚠ проверить. */
  bombHitReward: 1,
  /** §8: штраф объясняющей команде за подрыв в EASY, баланс не уходит ниже 0. */
  easyBombPenaltyPoints: 1,
  /** §10 п.3: множитель цены слова в финале, стекуется с темпом. ⚠ проверить. */
  finalWordMultiplier: 2,
  /** §11: блиц. */
  blitzDurationSec: TURN_DURATION_SEC,
  blitzWordsMax: 10,
  blitzWordPoints: 1,
  /** §11: после двух ничейных серий партия объявляется ничьей. */
  blitzMaxSeries: 2,
  /** §6 экран 1: ограничение длины слова-ловушки. */
  minBombWordLength: 2,
  maxBombWordLength: 30,
  /** §9: цена одного дополнительного поля ловушки. */
  extraTrapPrice: 1,
  /** §9: цена разминирования, не больше одного за ход. */
  disarmPrice: 1,

  /** §6 экран 2: время и множитель по темпу. */
  tempo: {
    NORMAL: { durationSec: TURN_DURATION_SEC, wordMultiplier: 1 },
    FAST: { durationSec: 30, wordMultiplier: 2 },
    LIGHTNING: { durationSec: 15, wordMultiplier: 3 },
  },

  /** §3.1: вся разница между режимами — таймер ловушек и судьба хода при подрыве. */
  modes: {
    EASY: { hasTrapSetupTimer: false, bombEndsTurn: false },
    NORMAL: { hasTrapSetupTimer: false, bombEndsTurn: true },
    HARDCORE: { hasTrapSetupTimer: true, bombEndsTurn: true },
  },

  /** §5: правила раскрываются по раундам, по одному слою за раунд. */
  unlocksAtRound: {
    tempo: 2,
    shop: 3,
    disarm: 4,
  },

  /** §9: числовые параметры отдельных усложнений. */
  curseParams: {
    /** THREE_GUESSES: третья неверная попытка = TIMEOUT. */
    threeGuessesAttempts: 3,
    /** SILENT_START: первые секунды хода говорить нельзя. */
    silentStartSec: 10,
    /** THREE_WORDS: длина одной подсказки. */
    threeWordsMaxWords: 3,
    /** FORBIDDEN_LETTER / TWO_LETTERS: сколько букв выбирает покупатель. */
    forbiddenLetterCount: 1,
    twoLettersCount: 2,
  },

  /** §13: необязательные модули выпускаются после прогонов, по умолчанию выключены. */
  modules: {
    openTrap: false,
    duelMode: false,
  },
};

/**
 * Единица времени, а не число правил: конфиг хранит длительности в секундах,
 * а отметки времени приходят в миллисекундах (Date.now).
 */
export const MS_IN_SECOND = 1000;
