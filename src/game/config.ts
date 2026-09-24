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

/** §5: раскрытие по одному слою за раунд — EASY и NORMAL. */
const STEPWISE_UNLOCKS = { tempo: 2, shop: 3, disarm: 4 } as const;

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
  /** Таймер ввода мин есть только в HARDCORE. */
  hasMineSetupTimer: boolean;
  /** В EASY подрыв не завершает ход, а лишь штрафует. */
  bombEndsTurn: boolean;
  /** §5: раскрытие по раундам — в HARDCORE сжато (правила 1.25). */
  unlocksAtRound: RoundUnlocks;
  /** §9: цена разминирования; в HARDCORE дороже — открыто раньше (правила 1.25). */
  disarmPrice: number;
  /** §6 экран 3: неверных ответов на ход; null — без ограничения и без слова «Ответ». */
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
  mineSetupDurationSec: number;
  wordBasePoints: number;
  minesPerRound: readonly number[];
  maxExtraMines: number;
  prankOfferPerTier: number;
  bombHitReward: number;
  easyBombPenaltyPoints: number;
  finalWordMultiplier: number;
  blitzDurationSec: number;
  blitzWordsMax: number;
  blitzWordPoints: number;
  blitzMaxSeries: number;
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
  };
  modules: {
    openMine: boolean;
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
  /** §3: только в HARDCORE; в остальных режимах таймера мин нет. */
  mineSetupDurationSec: 45,
  /** §8: цена слова при темпе ×1. */
  wordBasePoints: 1,
  /** §5: норма мин по раундам, индекс = номер раунда минус один. */
  minesPerRound: [3, 4, 5, 6, 7],
  maxExtraMines: 2,
  /** §9: витрина — по одной случайной карте каждой категории. */
  prankOfferPerTier: 1,
  /** §8: очки минирующей команде за сработавшую мину. ⚠ проверить. */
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
   */
  modes: {
    EASY: {
      hasMineSetupTimer: false,
      bombEndsTurn: false,
      unlocksAtRound: STEPWISE_UNLOCKS,
      disarmPrice: 1,
      answersPerTurn: null,
      hasModeIntro: false,
    },
    NORMAL: {
      hasMineSetupTimer: false,
      bombEndsTurn: true,
      unlocksAtRound: STEPWISE_UNLOCKS,
      disarmPrice: 1,
      answersPerTurn: null,
      hasModeIntro: false,
    },
    HARDCORE: {
      hasMineSetupTimer: true,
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
