/**
 * Магазин пакостей: каталог и колоды (§9).
 *
 * Колода работает как набор слов (§14): вытянутая карта в колоду не
 * возвращается — она лежит в витрине команды до конца партии, купленная тоже:
 * она остаётся в слоте использованной (правила 1.21). В отработанные (`discard`)
 * витрины уходят в конце партии. Когда тянуть больше нечего, отработанные
 * перетасовываются обратно.
 *
 * Весь недетерминизм инъецируется: `random` приходит аргументом (ARCHITECTURE §3).
 *
 * Сверено с сидом (прогон 2026-09-19):
 *   §9       каталог — 11 карт: по 4 в категориях 1 и 2, 3 в категории 3
 *            (правила 1.19), цена = категория
 *   SHOP-07  после трёх выданных карт категории 1 четвёртой приходит
 *            последняя неиспользованная, затем тянуть нечего → null
 *   SHOP-07  колода из одних отработанных тасуется и снова выдаёт карты
 *   —        один сид даёт один и тот же порядок; тасование не теряет карт
 *
 * Разминирование по выбору (правила 1.18) сверено одноразовым скриптом
 * вместе с turn-machine и invariants (прогон 2026-09-22):
 *   EXPL-05  р4, 6 мин, баланс 3, выбрана №1 → снята ровно она, баланс 2,
 *            список хода остался из 6, живых 5 (без «водоём»)
 *   EXPL-05  выбрана №3 → снят «пляж»; второе за ход → ALREADY_DISARMED
 *   EXPL-06  баланс 0 → NOT_ENOUGH_POINTS (и у canDisarm, и у покупки)
 *   EXPL-07  р3 → LOCKED_UNTIL_ROUND
 *   EXPL-08  мин нет → NOTHING_TO_DISARM, даже при нуле очков
 *   EXPL-09  мина одна → LAST_BOMB, даже при нуле очков; две → разрешено
 *   —        номер вне списка (№7 из шести, −1) → NO_SUCH_BOMB
 *   MINE-09  поля «Водоём», пусто, пусто, « Пляж » → мины №1 «водоём», №2 «пляж»
 *   JUDGE-02 касание снятой мины ход не меняет; живой — BOMB_HIT
 *   INV      чистый ход молчит; снят №9 → UNKNOWN_DISARMED_BOMB;
 *            подрыв на снятой → UNKNOWN_BOMB_HIT
 *
 * После переименования в пакости и мины и снятия «Трёх попыток» (правила 1.19)
 * перепроверено одноразовым скриптом (прогон 2026-09-23), числа прежние:
 *   §9       каталог 11 карт, категории 4 / 4 / 3, THREE_GUESSES в нём нет
 *   —        категория 3 из трёх карт: 20 покупок подряд при второй команде
 *            с картой в витрине — все три карты учтены, выдача не пустеет
 *   SHOP-04  баланс 4, карта категории 3 → 1; вторая за ход → PRANK_ALREADY_BOUGHT
 *   SHOP-05  TWO_LETTERS с одной буквой → LETTERS_REQUIRED
 *   SHOP-08  докупка 3 → 2; третья → EXTRA_MINES_LIMIT
 *   SHOP-09  баланс 1, категория 3 → NOT_ENOUGH_POINTS
 *   SCORE-01…06, FINAL-04, MINE-04…07/09 — в шапках scoring.ts и mines.ts,
 *            значения совпали
 *
 * Корзина (правила 1.20) сверена одноразовым скриптом через store на настоящем
 * json-store — партия доиграна до магазина р3 (прогон 2026-09-23):
 *   SHOP-04  баланс 4, в корзине карта за 3 → остаток 1; вторая пакость →
 *            PRANK_ALREADY_BOUGHT
 *   SHOP-12  «−» → остаток 4, остальные карты снова кладутся; взяли карту
 *            за 1 → остаток 3
 *   SHOP-05  FORBIDDEN_LETTER без буквы и TWO_LETTERS с одной → LETTERS_REQUIRED;
 *            «−» вынимает карту вместе с буквами
 *   SHOP-08  баланс 3: две мины → остаток 1, третья → EXTRA_MINES_LIMIT;
 *            «−» ниже нуля не уводит
 *   SHOP-09  баланс 1: категория 3 → NOT_ENOUGH_POINTS, категория 1 можно;
 *            после мины в корзине и категория 1 → NOT_ENOUGH_POINTS
 *   —        корзина за 5 при балансе 4: оплата отказывает, store не трогает
 *            ни баланс, ни состояние (ход остался в SHOP)
 *   SHOP-04  оплата «карта за 3 + мина»: баланс 4 → 0, ход в MINE_SETUP,
 *            пакость хода — купленная, мин +1 (про судьбу карты — ниже, 1.21)
 *   SHOP-10  пустая корзина: баланс не тронут, пакости нет, витрина та же
 *
 * Использованная пакость (правила 1.21) — тот же способ, партия до р4:
 *   SHOP-06  куплена карта за 3 в р3 → она в слоте 3, категория 3 помечена
 *            использованной, в отбой не ушла; у второй команды — ничего
 *   SHOP-06  в р4 у покупателя в слоте 3 та же карта; положить её →
 *            PRANK_USED (раньше нехватки очков), store отказывает и ничего не
 *            меняет; категория 1 по-прежнему покупается
 *   §12      все 11 карт учтены: колоды, отбой и обе витрины без повторов
 *
 * Режимы разведены (правила 1.27) — одноразовый скрипт вместе с game-flow,
 * turn-machine и invariants (прогон 2026-09-24), 37 проверок:
 *   ROUND-02 EASY 3,3,4,4,5; NORMAL 3…7; INV-03 EASY р4 +2 −1 → 5
 *   MINE-02  таймер мин: NORMAL 90 с, HARDCORE 45 с, EASY нет
 *   EXPL-11  EASY р4, баланс 0: разминировать можно, цена 0, баланс 0;
 *            второе за ход → ALREADY_DISARMED; р3 → LOCKED_UNTIL_ROUND;
 *            NORMAL при 0 → NOT_ENOUGH_POINTS (прежнее)
 *   SHOP-14  EASY: слот 3 пуст во всех раздачах; в корзину → NOT_IN_MODE
 *   SHOP-15  60 партий вперемешку по режимам на одних колодах: в NORMAL
 *            бывает ANSWER_CALL и не бывает THREE_GUESSES, в HARDCORE
 *            наоборот; витрины без нарушений INV-08/10; все 13 карт учтены
 *   JUDGE-13 NORMAL + ANSWER_CALL: лимит 5, старт с 0, пятый → ANSWERS_OUT,
 *            0 : 0, «Попытки кончились» есть в исправлении; без пакости
 *            лимита нет и «Мимо» ничего не меняет (JUDGE-12)
 *   JUDGE-14 HARDCORE + THREE_GUESSES: старт с 2, третий → ANSWERS_OUT
 *   INV-10   ANSWER_CALL в HARDCORE и THREE_GUESSES в NORMAL → PRANK_NOT_IN_MODE
 */

import { GameConfig } from './config';
import { isDisarmBlockedByTwist, isPrankBuiltIntoRound } from './final';
import { shuffle } from './shuffle';
import type {
  FinalTwistId,
  ActivePrank,
  GameMode,
  Prank,
  PrankDeck,
  PrankDecks,
  PrankId,
  PrankOffer,
  PrankTier,
  ShopCart,
} from './types';

/**
 * Категория каждой карты (§9, таблица). Mapped-тип по PrankId обязывает
 * перечислить все карты: новая карта без категории не соберётся.
 */
const PRANK_TIERS: { [Id in PrankId]: PrankTier } = {
  // 1 — лёгкие
  NO_HANDS: 1,
  ONE_LEG: 1,
  WHISPER: 1,
  BACK_TURNED: 1,
  // 2 — средние
  FORBIDDEN_LETTER: 2,
  NOUNS_ONLY: 2,
  THREE_WORDS: 2,
  IN_QUESTIONS: 2,
  // 3 — сложные
  ONE_WORD_HINTS: 3,
  SILENT_START: 3,
  TWO_LETTERS: 3,
  // Своя «тройка» режима (правила 1.27) — см. PRANK_ONLY_IN_MODE.
  ANSWER_CALL: 3,
  THREE_GUESSES: 3,
};

/**
 * §9, правила 1.27: карты, которые бывают только в одном режиме. «Ответ по
 * слову» приносит в обычный режим механику хардкора, а «Три попытки» отнимают
 * попытки, которые есть только в хардкоре, — в чужом режиме обе бессмысленны.
 */
const PRANK_ONLY_IN_MODE: { [Id in PrankId]?: GameMode } = {
  ANSWER_CALL: 'NORMAL',
  THREE_GUESSES: 'HARDCORE',
};

/** Ключи PRANK_TIERS — это ровно PrankId, отсюда приведение типа. */
const ALL_PRANK_IDS = Object.keys(PRANK_TIERS) as readonly PrankId[];

/** §9: порядок категорий в витрине — от дешёвой к дорогой. */
export const PRANK_TIERS_ORDER: readonly PrankTier[] = [1, 2, 3];

/** §9: цена пакости в очках равна номеру категории. */
export const prankPrice = (prank: Prank): number => prank.tier;

export const prankById = (id: PrankId): Prank => ({ id, tier: PRANK_TIERS[id] });

/**
 * §9, правила 1.27: может ли карта попасть в витрину партии этого режима —
 * категория не старше `maxPrankTier`, и карта не принадлежит другому режиму.
 */
export const isPrankInMode = (id: PrankId, gameMode: GameMode): boolean => {
  const onlyIn = PRANK_ONLY_IN_MODE[id];

  if (PRANK_TIERS[id] > GameConfig.modes[gameMode].maxPrankTier) return false;

  return onlyIn === undefined || onlyIn === gameMode;
};

/** §9: категории витрины режима — от дешёвой к дорогой. */
export const prankTiersForMode = (gameMode: GameMode): readonly PrankTier[] =>
  PRANK_TIERS_ORDER.filter((tier) => tier <= GameConfig.modes[gameMode].maxPrankTier);

/** Полный каталог из тринадцати карт (§9). */
export const PRANK_CATALOGUE: readonly Prank[] = ALL_PRANK_IDS.map(prankById);

export const pranksByTier = (tier: PrankTier): readonly PrankId[] =>
  ALL_PRANK_IDS.filter((id) => PRANK_TIERS[id] === tier);

export const createPrankDeck = (tier: PrankTier, random: () => number): PrankDeck => ({
  draw: shuffle(pranksByTier(tier), random),
  discard: [],
});

/** §9: колоды всех трёх категорий; живут в рамках вечера. */
export const createPrankDecks = (random: () => number): PrankDecks => ({
  1: createPrankDeck(1, random),
  2: createPrankDeck(2, random),
  3: createPrankDeck(3, random),
});

export type PrankDraw = {
  prank: Prank;
  /** Колода уже без вытянутой карты и, если понадобилось, с перетасованным сбросом. */
  deck: PrankDeck;
};

const ANY_PRANK = (): boolean => true;

/** Первая подходящая карта и колода без неё; остальные остаются на своих местах. */
const takeFirst = (
  ids: readonly PrankId[],
  isAllowed: (id: PrankId) => boolean,
): { id: PrankId; rest: readonly PrankId[] } | null => {
  const index = ids.findIndex(isAllowed);
  const id = ids[index];

  if (id === undefined) return null;

  return { id, rest: [...ids.slice(0, index), ...ids.slice(index + 1)] };
};

/**
 * Тянет верхнюю подходящую карту. Если подходящих в колоде нет — отработанные
 * перетасовываются и ложатся под неё (§9, SHOP-07).
 *
 * Неподходящие — карты чужого режима (правила 1.27) — пропускаются и остаются
 * в колоде на своих местах: режим меняется между партиями вечера, а колода одна.
 *
 * null означает, что подходящих карт нет вообще: все они разошлись по витринам
 * команд. При трёх и более картах категории на режим и двух командах это
 * невозможно, но тип честнее скрытого предположения.
 */
export const drawPrank = (
  deck: PrankDeck,
  random: () => number,
  isAllowed: (id: PrankId) => boolean = ANY_PRANK,
): PrankDraw | null => {
  const fromDraw = takeFirst(deck.draw, isAllowed);

  if (fromDraw !== null) {
    return { prank: prankById(fromDraw.id), deck: { draw: fromDraw.rest, discard: deck.discard } };
  }

  const fromReshuffled = takeFirst([...deck.draw, ...shuffle(deck.discard, random)], isAllowed);

  if (fromReshuffled === null) return null;

  return { prank: prankById(fromReshuffled.id), deck: { draw: fromReshuffled.rest, discard: [] } };
};

/** §9: купленная карта уходит в отработанные и вернётся только после перетасовки. */
export const discardPrank = (deck: PrankDeck, id: PrankId): PrankDeck => ({
  draw: deck.draw,
  discard: [...deck.discard, id],
});

// ─── Витрина команды (§9 «Витрина и колоды») ─────────────────────────────

export type PrankOfferDraw = {
  offer: PrankOffer;
  /** Колоды общие для вечера, поэтому возвращаются изменёнными. */
  decks: PrankDecks;
};

/**
 * Карта для слота. Если подходящих карт нет ни в колоде, ни в сбросе,
 * категория собирается заново из каталога: в игре это недостижимо (все 13 карт
 * всегда лежат в колоде, в сбросе или в чьей-то витрине — см.
 * returnPrankOfferToDecks), но молча вернуть «нет карты» слот не может.
 */
const drawForSlot = (
  deck: PrankDeck,
  tier: PrankTier,
  gameMode: GameMode,
  random: () => number,
): PrankDraw => {
  const isAllowed = (id: PrankId): boolean => isPrankInMode(id, gameMode);
  const drawn = drawPrank(deck, random, isAllowed);

  if (drawn !== null) return drawn;

  const rebuilt = drawPrank({ draw: pranksByTier(tier), discard: [] }, random, isAllowed);

  if (rebuilt === null) throw new Error(`Каталог пакостей пуст: категория ${tier}, ${gameMode}`);

  return rebuilt;
};

/**
 * §9, SHOP-02/14/15: витрина — по одной случайной карте каждой категории
 * режима. В EASY слота категории 3 нет, и её колода не тронута.
 */
export const createPrankOffer = (
  decks: PrankDecks,
  gameMode: GameMode,
  random: () => number,
): PrankOfferDraw => {
  const first = drawForSlot(decks[1], 1, gameMode, random);
  const second = drawForSlot(decks[2], 2, gameMode, random);
  const third = prankTiersForMode(gameMode).includes(3)
    ? drawForSlot(decks[3], 3, gameMode, random)
    : null;

  return {
    offer: { 1: first.prank, 2: second.prank, 3: third?.prank ?? null },
    decks: { 1: first.deck, 2: second.deck, 3: third?.deck ?? decks[3] },
  };
};

/** Карта слота витрины или null, если такого слота в режиме нет (EASY, категория 3). */
export const offerCard = (offer: PrankOffer, tier: PrankTier): Prank | null => offer[tier];

/**
 * Возвращает карты витрины в отработанные — вызывается при закрытии партии.
 *
 * §9: витрина живёт партию, по её окончании карты уходят в отработанные, и
 * §12 требует, чтобы все 11 карт вечера всегда были учтены — в колоде, в
 * отработанных или в чьей-то витрине.
 *
 * Без возврата карты утекали бы навсегда: за две партии две команды вынимают
 * из категории все четыре карты, и третьей партии тянуть уже нечего.
 */
export const returnPrankOfferToDecks = (offer: PrankOffer, decks: PrankDecks): PrankDecks => ({
  1: discardPrank(decks[1], offer[1].id),
  2: discardPrank(decks[2], offer[2].id),
  3: offer[3] === null ? decks[3] : discardPrank(decks[3], offer[3].id),
});

// ─── Покупки (§9 «Прочие покупки», §8, §12) ──────────────────────────────

/** Причина отказа; текст подбирает UI через i18next, как в mines.ts. */
export type PurchaseError =
  | 'NOT_ENOUGH_POINTS'
  | 'PRANK_ALREADY_BOUGHT'
  | 'PRANK_USED'
  | 'EXTRA_MINES_LIMIT'
  | 'ALREADY_DISARMED'
  | 'NOTHING_TO_DISARM'
  | 'LAST_BOMB'
  | 'NO_SUCH_BOMB'
  | 'LOCKED_UNTIL_ROUND'
  | 'LETTERS_REQUIRED'
  | 'NOT_IN_MODE'
  /** §10 п.5 (правила 1.28): «Руки за спиной» в финале — уже правило раунда. */
  | 'FINAL_NO_HANDS'
  /** §10 п.6 (правила 1.32): подвох «Без разминирования» — мины в финале не снимаются. */
  | 'TWIST_NO_DISARM'
  /** §12 (правила 1.39): разминирование — только после раскрытия слова, не вслепую. */
  | 'NOT_REVEALED';

/**
 * Результат покупки. Функции чистые, поэтому UI зовёт их и для того, чтобы
 * понять, активна ли кнопка (SHOP-09), и для самой покупки.
 *
 * Проверено одноразовым скриптом: SHOP-04 (баланс 4 − карта 3 = 1, вторая
 * покупка за ход — PRANK_ALREADY_BOUGHT), SHOP-05 (1 буква для
 * FORBIDDEN_LETTER, 2 для TWO_LETTERS, пусто — LETTERS_REQUIRED),
 * SHOP-08 (3 → 2 → 1, третья докупка — EXTRA_MINES_LIMIT),
 * SHOP-09 (баланс 1: категория 1 доступна, категория 3 — NOT_ENOUGH_POINTS).
 */
export type PurchaseResult<TPurchase> =
  { isAllowed: true; purchase: TPurchase } | { isAllowed: false; error: PurchaseError };

/**
 * Сколько мин разминирование обязано оставить (правила 1.18): без мин ход —
 * обычный «Алиас», а игра про мины. Не баланс, а форма правила, поэтому здесь,
 * а не в GameConfig.
 */
const BOMBS_LEFT_AFTER_DISARM = 1;

const refuse = <T>(error: PurchaseError): PurchaseResult<T> => ({ isAllowed: false, error });

/** §9: сколько букв выбирает покупатель при покупке карты. */
export const requiredLetterCount = (id: PrankId): number => {
  if (id === 'FORBIDDEN_LETTER') return GameConfig.prankParams.forbiddenLetterCount;
  if (id === 'TWO_LETTERS') return GameConfig.prankParams.twoLettersCount;

  return 0;
};

export type PrankPurchaseInput = {
  prank: Prank;
  /** Выбранные буквы для FORBIDDEN_LETTER/TWO_LETTERS, иначе пусто (SHOP-05). */
  letters: readonly string[];
  balance: number;
  round: number;
  gameMode: GameMode;
  /** §9: не больше одной пакости за ход. */
  hasBoughtPrank: boolean;
};

export type PrankPurchase = {
  activePrank: ActivePrank;
  price: number;
  /** §8: списывается сразу и не возвращается, чем бы ход ни кончился. */
  balanceAfter: number;
};

/**
 * §9, SHOP-09: можно ли вообще покупать эту карту — всё, кроме выбора букв.
 * Отдельно от buyPrank, потому что кнопка «Купить» активна **до** того, как
 * буквы выбраны: сначала нажимают её, и только потом появляется выбор.
 * null — препятствий нет.
 */
export const canBuyPrank = ({
  prank,
  balance,
  round,
  gameMode,
  hasBoughtPrank,
}: Omit<PrankPurchaseInput, 'letters'>): PurchaseError | null => {
  if (round < GameConfig.modes[gameMode].unlocksAtRound.shop) return 'LOCKED_UNTIL_ROUND';
  // Раньше «уже выбрана» и очков: ни другая корзина, ни баланс карту в финале не вернут.
  if (isPrankBuiltIntoRound(prank.id, round)) return 'FINAL_NO_HANDS';
  if (hasBoughtPrank) return 'PRANK_ALREADY_BOUGHT';
  if (prankPrice(prank) > balance) return 'NOT_ENOUGH_POINTS';

  return null;
};

/** §9, SHOP-04/05/09: покупка пакости. */
export const buyPrank = ({
  prank,
  letters,
  balance,
  round,
  gameMode,
  hasBoughtPrank,
}: PrankPurchaseInput): PurchaseResult<PrankPurchase> => {
  const blocked = canBuyPrank({ prank, balance, round, gameMode, hasBoughtPrank });

  if (blocked !== null) return refuse(blocked);

  const price = prankPrice(prank);

  if (letters.length !== requiredLetterCount(prank.id)) return refuse('LETTERS_REQUIRED');

  return {
    isAllowed: true,
    purchase: {
      activePrank: { prank, letters },
      price,
      balanceAfter: balance - price,
    },
  };
};

export type ExtraMineInput = {
  balance: number;
  /** Сколько полей уже докуплено в этом ходу. */
  extraMines: number;
  round: number;
  gameMode: GameMode;
};

export type SimplePurchase = {
  price: number;
  balanceAfter: number;
};

/** §9, SHOP-08: докупка одного поля мины, до maxExtraMines за ход. */
export const buyExtraMine = ({
  balance,
  extraMines,
  round,
  gameMode,
}: ExtraMineInput): PurchaseResult<SimplePurchase> => {
  if (round < GameConfig.modes[gameMode].unlocksAtRound.shop) return refuse('LOCKED_UNTIL_ROUND');
  if (extraMines >= GameConfig.maxExtraMines) return refuse('EXTRA_MINES_LIMIT');

  const price = GameConfig.extraMinePrice;

  if (price > balance) return refuse('NOT_ENOUGH_POINTS');

  return { isAllowed: true, purchase: { price, balanceAfter: balance - price } };
};

export type DisarmInput = {
  balance: number;
  round: number;
  gameMode: GameMode;
  /** §6 экран 2: не больше одного разминирования за ход. */
  hasDisarmed: boolean;
  /** Сколько мин вписал соперник: пустой список снимать нечего (EXPL-08). */
  bombCount: number;
  /** §10 п.6: подвох партии — «Без разминирования» закрывает покупку в финале. */
  finalTwist: FinalTwistId | null;
  /** §12 (правила 1.39): слово хоть раз открыто — `revealedAt` задан. */
  isRevealed: boolean;
};

/**
 * §6 экран 2, EXPL-06/07: можно ли разминировать прямо сейчас. `null` —
 * препятствий нет.
 *
 * Отдельно от `buyDisarm`, потому что состояние кнопки нужно **до** нажатия:
 * повторять здесь цену, раунд и «одно за ход» значило бы завести второй
 * источник правил §9 в экране.
 *
 * Правила 1.39 (6.29.2) проверены одноразовым скриптом, 16 случаев:
 *   до раскрытия → NOT_REVEALED, ход не изменился (и через `disarmBombWord`);
 *   EXPL-05 после раскрытия №1 снята, баланс 3 → 2; EXPL-04 после запирания
 *   №3 снята; р3 и «Без разминирования» до раскрытия — LOCKED_UNTIL_ROUND и
 *   TWIST_NO_DISARM (причины «на весь ход» раньше); без мин до раскрытия —
 *   NOT_REVEALED; после раскрытия EXPL-06/08/09/10 — NOT_ENOUGH_POINTS,
 *   NOTHING_TO_DISARM, LAST_BOMB, NOT_ENOUGH_POINTS; EXPL-11 — null;
 *   повтор — ALREADY_DISARMED; `checkTurn`: снята до раскрытия →
 *   DISARMED_BEFORE_REVEAL, после — чисто.
 */
export const canDisarm = ({
  balance,
  round,
  gameMode,
  hasDisarmed,
  bombCount,
  finalTwist,
  isRevealed,
}: DisarmInput): PurchaseError | null => {
  if (round < GameConfig.modes[gameMode].unlocksAtRound.disarm) return 'LOCKED_UNTIL_ROUND';
  // Раньше мин и очков: подвох закрывает разминирование целиком (FINAL-10).
  if (isDisarmBlockedByTwist(round, finalTwist)) return 'TWIST_NO_DISARM';
  // После причин «на весь ход» и раньше остальных (правила 1.39): до касания
  // карточки экран зовёт к одному действию, и «нечего снимать» или «не хватает
  // очков» там звучали бы невпопад. Запирание слова не мешает — отметка остаётся.
  if (!isRevealed) return 'NOT_REVEALED';
  if (hasDisarmed) return 'ALREADY_DISARMED';
  // Раньше очков: без мин экран говорит «нечего», а не «не хватает» (EXPL-08).
  if (bombCount === 0) return 'NOTHING_TO_DISARM';
  if (bombCount <= BOMBS_LEFT_AFTER_DISARM) return 'LAST_BOMB';
  if (GameConfig.modes[gameMode].disarmPrice > balance) return 'NOT_ENOUGH_POINTS';

  return null;
};

/**
 * §6 экран 2, §9: разминирование покупает объясняющая команда, с 4-го раунда
 * (в HARDCORE — со 2-го и дороже, правила 1.25).
 * Живёт здесь, а не в автомате хода: проверки те же, что у остальных покупок.
 */
export const buyDisarm = (input: DisarmInput): PurchaseResult<SimplePurchase> => {
  const { balance } = input;
  const blocked = canDisarm(input);

  if (blocked !== null) return refuse(blocked);

  const price = GameConfig.modes[input.gameMode].disarmPrice;

  return { isAllowed: true, purchase: { price, balanceAfter: balance - price } };
};

// ─── Корзина магазина (§6 экран 0, правила 1.20) ─────────────────────────

/**
 * Корзина — отложенная покупка: «+» кладёт, «−» вынимает, а очки списываются
 * только при уходе из магазина. Проверки не дублируются: добавление спрашивает
 * те же `canBuyPrank` и `buyExtraMine`, что и оплата, только баланс для них —
 * остаток после корзины. Так «+» гаснет ровно тогда, когда оплата отказала бы.
 */
export const EMPTY_SHOP_CART: ShopCart = { prank: null, extraMines: 0 };

/** Витрина, баланс и раунд — всё, от чего зависит, что можно положить. */
export type ShopCartContext = {
  offer: PrankOffer;
  balance: number;
  round: number;
  gameMode: GameMode;
  /** Правила 1.21: категории, из которых команда уже покупала в этой партии. */
  usedTiers: readonly PrankTier[];
};

export type ShopCartResult =
  { isAllowed: true; cart: ShopCart } | { isAllowed: false; error: PurchaseError };

export const isShopCartEmpty = (cart: ShopCart): boolean =>
  cart.prank === null && cart.extraMines === 0;

/** Сумма корзины в очках: пакость по цене категории плюс докупленные поля. */
export const shopCartTotal = (cart: ShopCart, offer: PrankOffer): number => {
  const card = cart.prank === null ? null : offerCard(offer, cart.prank.tier);

  return (card === null ? 0 : prankPrice(card)) + cart.extraMines * GameConfig.extraMinePrice;
};

/** Остаток после корзины — его и показывает баланс магазина (SHOP-04). */
export const shopCartRemainder = (cart: ShopCart, context: ShopCartContext): number =>
  context.balance - shopCartTotal(cart, context.offer);

/**
 * Можно ли положить карту категории `tier`. Порядок причин — от `canBuyPrank`:
 * раунд, «одна пакость за ход» (пока в корзине есть другая), нехватка остатка.
 * null — препятствий нет.
 */
export const canAddPrankToCart = (
  cart: ShopCart,
  tier: PrankTier,
  context: ShopCartContext,
): PurchaseError | null => {
  // Правила 1.21: использованная карта не продаётся — раньше прочих причин,
  // потому что ни очки, ни пустая корзина её уже не вернут.
  if (context.usedTiers.includes(tier)) return 'PRANK_USED';

  const card = offerCard(context.offer, tier);

  // Правила 1.27: слота этой категории в режиме нет (EASY, категория 3).
  if (card === null) return 'NOT_IN_MODE';

  return canBuyPrank({
    prank: card,
    balance: shopCartRemainder(cart, context),
    round: context.round,
    gameMode: context.gameMode,
    hasBoughtPrank: cart.prank !== null,
  });
};

/** SHOP-04/05: пакость в корзину; буквы нужны там же, где при покупке. */
export const addPrankToCart = (
  cart: ShopCart,
  tier: PrankTier,
  letters: readonly string[],
  context: ShopCartContext,
): ShopCartResult => {
  const blocked = canAddPrankToCart(cart, tier, context);

  if (blocked !== null) return { isAllowed: false, error: blocked };

  const card = offerCard(context.offer, tier);

  if (card === null || letters.length !== requiredLetterCount(card.id)) {
    return { isAllowed: false, error: 'LETTERS_REQUIRED' };
  }

  return { isAllowed: true, cart: { ...cart, prank: { tier, letters } } };
};

/** SHOP-12: «−» вынимает пакость вместе с буквами — очки возвращаются в остаток. */
export const removePrankFromCart = (cart: ShopCart): ShopCart => ({ ...cart, prank: null });

/** SHOP-08/09: можно ли положить ещё одно поле мины. null — можно. */
export const canAddExtraMineToCart = (
  cart: ShopCart,
  context: ShopCartContext,
): PurchaseError | null => {
  const check = buyExtraMine({
    balance: shopCartRemainder(cart, context),
    extraMines: cart.extraMines,
    round: context.round,
    gameMode: context.gameMode,
  });

  return check.isAllowed ? null : check.error;
};

export const addExtraMineToCart = (cart: ShopCart, context: ShopCartContext): ShopCartResult => {
  const blocked = canAddExtraMineToCart(cart, context);

  if (blocked !== null) return { isAllowed: false, error: blocked };

  return { isAllowed: true, cart: { ...cart, extraMines: cart.extraMines + 1 } };
};

/** «−» у «Ещё мины»: ниже нуля счётчик не уходит. */
export const removeExtraMineFromCart = (cart: ShopCart): ShopCart => ({
  ...cart,
  extraMines: Math.max(0, cart.extraMines - 1),
});

export type ShopCheckout = {
  activePrank: ActivePrank | null;
  /** Категория купленной карты: store помечает её использованной (правила 1.21). */
  boughtTier: PrankTier | null;
  extraMines: number;
  balanceAfter: number;
};

/**
 * Оплата корзины при уходе из магазина (§8, правила 1.20): покупки проводятся
 * по очереди теми же `buyPrank` и `buyExtraMine`, каждая от баланса после
 * предыдущей, — списывается ровно сумма корзины. Пустая корзина проходит,
 * ничего не списав. Отказ любой покупки отменяет оплату целиком.
 */
export const checkoutShopCart = (
  cart: ShopCart,
  context: ShopCartContext,
): PurchaseResult<ShopCheckout> => {
  let balance = context.balance;
  let activePrank: ActivePrank | null = null;

  if (cart.prank !== null) {
    if (context.usedTiers.includes(cart.prank.tier)) return refuse('PRANK_USED');

    const card = offerCard(context.offer, cart.prank.tier);

    if (card === null) return refuse('NOT_IN_MODE');

    const bought = buyPrank({
      prank: card,
      letters: cart.prank.letters,
      balance,
      round: context.round,
      gameMode: context.gameMode,
      hasBoughtPrank: false,
    });

    if (!bought.isAllowed) return refuse(bought.error);

    balance = bought.purchase.balanceAfter;
    activePrank = bought.purchase.activePrank;
  }

  for (let alreadyBought = 0; alreadyBought < cart.extraMines; alreadyBought += 1) {
    const extra = buyExtraMine({
      balance,
      extraMines: alreadyBought,
      round: context.round,
      gameMode: context.gameMode,
    });

    if (!extra.isAllowed) return refuse(extra.error);

    balance = extra.purchase.balanceAfter;
  }

  return {
    isAllowed: true,
    purchase: {
      activePrank,
      boughtTier: cart.prank?.tier ?? null,
      extraMines: cart.extraMines,
      balanceAfter: balance,
    },
  };
};
