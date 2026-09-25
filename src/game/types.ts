/**
 * Типы домена (§2). Идентификаторы взяты из таблицы терминов дословно —
 * синонимы запрещены, иначе код и правила разъезжаются.
 *
 * Всё здесь обязано быть JSON-совместимым: снимок партии сериализуется
 * в AsyncStorage (§14), поэтому никаких Map, Set и Date — только примитивы,
 * массивы и объекты.
 */

// ─── Режимы, темп, исходы ────────────────────────────────────────────────

/** §3.1: режим выбирается на вечер и меняет поведение подрыва. */
export type GameMode = 'EASY' | 'NORMAL' | 'HARDCORE';

/** §6 экран 2: темп задаёт длительность хода и множитель цены слова. */
export type Tempo = 'NORMAL' | 'FAST' | 'LIGHTNING';

/** §6 экран 3: событие, завершающее ход (в EASY подрыв — промежуточный). */
export type TurnOutcome = 'GUESSED' | 'BOMB_HIT' | 'TIMEOUT' | 'ANSWERS_OUT';

/**
 * §2, §6 экран 4 (правила 1.24): что судьи говорят об итоге хода.
 * Исправляется исход и подрывы, а не очки — очки пересчитывает §8.
 */
export type ResultCorrection = {
  outcome: TurnOutcome;
  /** NORMAL/HARDCORE: ровно одна мина при BOMB_HIT, иначе ни одной; EASY — любые живые. */
  hitBombWords: readonly string[];
};

// ─── Игроки и команды ────────────────────────────────────────────────────

/**
 * §4 п.2: номер игрока постоянен и задаёт очередь объясняющих; меняется
 * только имя — кубиком или вручную.
 *
 * Имя не хранится строкой: по умолчанию это зверь команды плюс номер
 * («Барсук 2»), поэтому смена названия команды переименовывает состав сама.
 * `customName` — вписанное вручную имя, оно перекрывает сборку.
 */
export type Player = {
  number: number;
  customName: string | null;
};

/**
 * Две команды различаются тем, кто ходит первым (§4 п.4, монетка).
 * Обозначения A/B из §6 намеренно не используются: там это роли в ходу
 * (минирующая/объясняющая), а не сами команды.
 */
export type TeamId = 'FIRST' | 'SECOND';

/** Пара значений «по одному на команду» — форма, повторяющаяся всюду. */
export type ByTeam<T> = { [Id in TeamId]: T };

/**
 * §2 + §14: состав и название живут в рамках вечера, а не партии,
 * поэтому баланс сюда не входит — он в TeamGameState.
 */
export type Team = {
  id: TeamId;
  /** §4 п.1: название — пара идентификаторов, строка собирается на показ. */
  adjectiveId: string;
  nounId: string;
  players: readonly Player[];
};

// ─── Пакости и магазин ────────────────────────────────────────────────

/** §9: цена пакости в очках равна номеру категории. */
export type PrankTier = 1 | 2 | 3;

/**
 * §9: тринадцать карт вечера. Две «тройки» — карты своего режима (правила
 * 1.27): ANSWER_CALL бывает только в NORMAL, THREE_GUESSES — только в HARDCORE.
 */
export type PrankId =
  | 'NO_HANDS'
  | 'ONE_LEG'
  | 'WHISPER'
  | 'BACK_TURNED'
  | 'FORBIDDEN_LETTER'
  | 'NOUNS_ONLY'
  | 'THREE_WORDS'
  | 'IN_QUESTIONS'
  | 'ONE_WORD_HINTS'
  | 'SILENT_START'
  | 'TWO_LETTERS'
  | 'ANSWER_CALL'
  | 'THREE_GUESSES';

/** Карта пакости как она лежит в каталоге и в витрине (§9). */
export type Prank = {
  id: PrankId;
  tier: PrankTier;
};

/**
 * Купленная пакость: FORBIDDEN_LETTER и TWO_LETTERS требуют букв,
 * которые минирующая команда выбирает в момент покупки (§9).
 */
export type ActivePrank = {
  prank: Prank;
  letters: readonly string[];
};

/**
 * §2, §6 экран 0 (правила 1.20): что команда отложила в магазине, но ещё не
 * оплатила. Пакость хранится категорией, а не картой: витрина та же весь
 * визит, и карта берётся из неё. Корзина не сохраняется — до ухода из
 * магазина ничего не куплено (SHOP-13).
 */
export type ShopCart = {
  prank: { tier: PrankTier; letters: readonly string[] } | null;
  extraMines: number;
};

/**
 * §2, §12: витрина — по одной карте на категорию режима. Ключ = категория,
 * поэтому «по одной» гарантирует сам тип. Слот категории 3 пуст в EASY
 * (правила 1.27: `maxPrankTier` 2), остальные есть всегда.
 */
export type PrankOffer = { 1: Prank; 2: Prank; 3: Prank | null };

/**
 * §9: колода категории работает как набор слов — выданное не возвращается,
 * пока категория не исчерпается. Колоды живут в рамках вечера.
 */
export type PrankDeck = {
  draw: readonly PrankId[];
  discard: readonly PrankId[];
};

export type PrankDecks = { [Tier in PrankTier]: PrankDeck };

// ─── Подвох финала (§10 п.6, правила 1.28) ───────────────────────────────

/** Жёсткое общее усложнение 5-го раунда; набор будет пополняться (план 7.0.4). */
export type FinalTwistId = 'MORE_MINES' | 'BLIND_TEMPO' | 'NO_DISARM' | 'HALF_TIME';

/**
 * §10 п.6: колода подвохов — как у пакостей: вытянутая карта уходит в отбой и
 * не показывается, пока колода не кончится. Живёт вечер (`Session`).
 */
export type FinalTwistDeck = {
  draw: readonly FinalTwistId[];
  discard: readonly FinalTwistId[];
};

// ─── Наборы слов ─────────────────────────────────────────────────────────

/** Язык набора; совпадает с локалями интерфейса, но это данные игры (§14). */
export type PackLanguage = 'ru' | 'en';

/** §11: блицу нужны только простые слова, поэтому сложность — у слова. */
export type WordDifficulty = 'SIMPLE' | 'MEDIUM' | 'HARD';

export type PackWord = {
  text: string;
  difficulty: WordDifficulty;
};

export type WordPack = {
  id: string;
  name: string;
  language: PackLanguage;
  words: readonly PackWord[];
};

// ─── Ход: автомат §15 как размеченное объединение ────────────────────────

/** Известно с момента создания хода (§6). */
type TurnCore = {
  round: number;
  explainingTeam: TeamId;
  miningTeam: TeamId;
  /** Номер игрока из explainerQueue объясняющей команды (§4). */
  explainer: number;
  targetWord: string;
  /** Докупленные поля мин, ≤ maxExtraMines (§9). */
  extraMines: number;
  activePrank: ActivePrank | null;
};

/**
 * Мины известны после экрана 1 (§6). Порядок — порядок вписанных полей без
 * пустых: индекс + 1 и есть номер мины (§6 экран 1, MINE-09).
 */
type WithBombWords = {
  bombWords: readonly string[];
};

/** Темп и разминирование зафиксированы после экрана 2 (§6). */
type WithTempo = {
  tempo: Tempo;
  /**
   * §6 экран 2: индекс снятой мины в `bombWords`, не более одной за ход.
   * Мина из списка не вычёркивается — судья видит её серой (правила 1.18);
   * живые мины вычисляет `activeBombWords`.
   */
  disarmedBombIndex: number | null;
};

/** Копится во время RUNNING (§6 экран 3, §8). */
type WithHits = {
  /** В EASY подрывов может быть несколько, каждая мина — не более раза. */
  hitBombWords: readonly string[];
  /**
   * §6 экран 3, правила 1.25: неверные ответы (`wrongAnswer`) после слова
   * «Ответ» — только в ходу с лимитом ответов (HARDCORE, «Ответ по слову» в
   * NORMAL, правила 1.27; `answersLimit`); в остальных ходах всегда 0. Под
   * «Тремя попытками» ход стартует не с нуля.
   */
  wrongAnswers: number;
};

/**
 * §15: состояния хода. Поле появляется в типе ровно тогда, когда правила
 * дают ему значение, — прочитать темп на экране мин компилятор не даст.
 *
 * `revealedAt` — отметка раскрытия шторки (§2 RevealGate): все таймеры
 * экрана считаются от неё, null означает «секрет ещё скрыт, таймер не идёт».
 */
export type Turn =
  | (TurnCore & { state: 'SHOP' })
  | (TurnCore & {
      state: 'MINE_SETUP';
      revealedAt: number | null;
      /** Заполняется по мере ввода, поэтому может быть неполным (§6). */
      bombWords: readonly string[];
    })
  | (TurnCore & WithBombWords & { state: 'HANDOVER_TO_EXPLAINER' })
  | (TurnCore &
      WithBombWords & {
        state: 'EXPLAINER_SETUP';
        revealedAt: number | null;
        /** null до выбора; по истечении таймера фиксируется NORMAL (§6). */
        tempo: Tempo | null;
        disarmedBombIndex: number | null;
      })
  | (TurnCore & WithBombWords & WithTempo & { state: 'HANDOVER_TO_JUDGE' })
  | (TurnCore &
      WithBombWords &
      WithTempo & {
        state: 'JUDGE_SETUP';
        /** Шторка списка мин у судьи (§6 экран 3). */
        revealedAt: number | null;
      })
  | (TurnCore &
      WithBombWords &
      WithTempo &
      WithHits & {
        state: 'RUNNING';
        /** Момент нажатия «Старт»; таймер темпа идёт от него (§6). */
        startedAt: number;
      })
  | (TurnCore &
      WithBombWords &
      WithTempo &
      WithHits & {
        state: 'RESULT';
        outcome: TurnOutcome;
        /** Начисления §8, уже с множителями темпа и финала. */
        pointsExplaining: number;
        pointsMining: number;
        /** Итог исправлен судьями (правила 1.24) — экран показывает чип «исправлено». */
        isCorrected: boolean;
      });

/** Список состояний выводится из Turn, чтобы они не разошлись (§15). */
export type TurnState = Turn['state'];

/** Ход в конкретном состоянии: TurnInState<'RUNNING'>. */
export type TurnInState<S extends TurnState> = Extract<Turn, { state: S }>;

/** Завершённый ход — единственное, что попадает в историю партии. */
export type FinishedTurn = TurnInState<'RESULT'>;

// ─── Партия ──────────────────────────────────────────────────────────────

/** §12: в раунде каждая команда делает ровно один ход. */
export type Round = {
  number: number;
  turns: readonly FinishedTurn[];
};

/** Состояние команды внутри одной партии: обнуляется с каждой новой (§4 п.5). */
export type TeamGameState = {
  /** §8: никогда не меньше нуля. */
  balance: number;
  /** §10 п.1: тай-брейк при равном счёте перед финалом. */
  bombHitsSuffered: number;
  /** §9: некупленные карты остаются между раундами. */
  prankOffer: PrankOffer;
  /**
   * §9, правила 1.21: категории, из которых команда уже купила пакость в этой
   * партии. Купленная карта остаётся в слоте серой и больше не продаётся.
   */
  usedPrankTiers: readonly PrankTier[];
  /** §4: позиция в очереди объясняющих, по кругу. */
  nextExplainerIndex: number;
};

/** §11: одна серия тай-брейка — по блиц-ходу на команду. */
/** §11, правила 1.35: объясняющего команда выбирает сама — ход его не знает. */
export type BlitzTurn = {
  team: TeamId;
  /** Таймер блица идёт от старта хода (§6, отметки времени). */
  startedAt: number | null;
  /**
   * Слово на экране: ещё не угадано и не пропущено. null — ход не начат или
   * кончился. Отдельно от решённых, иначе 10-е слово сгорало бы в момент показа.
   */
  currentWord: string | null;
  /** Решённые слова — угаданные и пропущенные; пропущенные сгорают (§11). */
  shownWords: readonly string[];
  guessedWords: readonly string[];
};

export type BlitzRound = {
  number: number;
  turns: readonly BlitzTurn[];
};

/** §15: состояния партии. */
export type GameStage = 'SETUP' | 'ROUND' | 'FINAL' | 'BLITZ' | 'FINISHED';

/**
 * Итог партии; `FRIENDSHIP_WIN` — «Победила дружба»: ничья после двух серий
 * блица, обеим командам +1 в счёт вечера (§11, §14, правила 1.28).
 */
export type GameResult = TeamId | 'FRIENDSHIP_WIN';

export type Game = {
  gameMode: GameMode;
  wordPackId: string;
  stage: GameStage;
  /** Номер текущего раунда, от 1 до roundsTotal (§5). */
  round: number;
  /** §4 п.4: кто ходит первым по итогам монетки. */
  firstTeam: TeamId;
  teamStates: ByTeam<TeamGameState>;
  currentTurn: Turn | null;
  rounds: readonly Round[];
  /**
   * §10 п.6: подвох финала — один на партию, тянется при входе в финал и
   * действует на оба финальных хода; null — до финала (INV-11).
   */
  finalTwist: FinalTwistId | null;
  /** §11: не больше двух серий. */
  blitzRounds: readonly BlitzRound[];
  /**
   * §11: кто открывает текущую серию блица — лидеры, поровну — монетка. Хранится
   * в партии: перезапуск посреди серии не должен бросать монетку заново.
   * null — серия не открыта.
   */
  blitzLead: TeamId | null;
  /** §11: идущий ход блица; `startedAt` null — ждёт «Начали». */
  currentBlitzTurn: BlitzTurn | null;
  result: GameResult | null;
  /**
   * Правила 1.23: партия на паузе с этой отметки, часы всех таймеров стоят;
   * null — идёт. Возобновление сдвигает отметки начала (`pause.ts`).
   */
  pausedAt: number | null;
};

// ─── Вечер ───────────────────────────────────────────────────────────────

/**
 * §14: всё, что живёт в рамках вечера. Использованные слова сюда не входят —
 * они переживают вечер и хранятся отдельно, по наборам.
 */
export type Session = {
  teams: ByTeam<Team>;
  /** §3.1: режим выбирается на вечер, между партиями его можно сменить. */
  gameMode: GameMode;
  wordPackId: string;
  /** §4 п.3: сложность слов набора; null — слова любой сложности. */
  difficulty: WordDifficulty | null;
  /** Счёт побед между командами за вечер (например, 3:2). */
  wins: ByTeam<number>;
  /** §9: колоды пакостей живут в рамках вечера. */
  prankDecks: PrankDecks;
  /** §10 п.6: колода подвохов финала — тоже вечерняя. */
  finalTwistDeck: FinalTwistDeck;
  /** §14 (правила 1.33): копилка званий вечера. */
  eveningStats: EveningStats;
  /** Текущая или последняя партия — источник «Продолжить» (§14). */
  game: Game | null;
};

/** Объясняющий вечера: команда + постоянный номер игрока (§4 п.2). */
export type PlayerRef = { team: TeamId; player: number };

/** Счётчики одного объясняющего за вечер: «Ходячая мина» и «Спринтер». */
export type ExplainerStats = PlayerRef & {
  /** Сработавшие мины на его ходах. */
  blasts: number;
  /** Очки за отгаданные слова на FAST и LIGHTNING, с финальным множителем. */
  sprintPoints: number;
};

/**
 * §14, правила 1.33: из чего считаются звания — только сыгранные до конца
 * партии, без блица. Копится при конце партии (`applyGameToSession`), сами
 * звания вычисляются (`eveningTitles`), а не хранятся.
 */
export type EveningStats = {
  /** «Сапёр»: мины, вписанные командой (снятые тоже), и сработавшие из них. */
  mines: ByTeam<{ placed: number; hit: number }>;
  explainers: readonly ExplainerStats[];
};
