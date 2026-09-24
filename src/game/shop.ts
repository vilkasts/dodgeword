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
 */

import { GameConfig } from './config';
import type {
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
};

/** Ключи PRANK_TIERS — это ровно PrankId, отсюда приведение типа. */
const ALL_PRANK_IDS = Object.keys(PRANK_TIERS) as readonly PrankId[];

/** §9: порядок категорий в витрине — от дешёвой к дорогой. */
export const PRANK_TIERS_ORDER: readonly PrankTier[] = [1, 2, 3];

/** §9: цена пакости в очках равна номеру категории. */
export const prankPrice = (prank: Prank): number => prank.tier;

export const prankById = (id: PrankId): Prank => ({ id, tier: PRANK_TIERS[id] });

/** Полный каталог из одиннадцати карт (§9). */
export const PRANK_CATALOGUE: readonly Prank[] = ALL_PRANK_IDS.map(prankById);

export const pranksByTier = (tier: PrankTier): readonly PrankId[] =>
  ALL_PRANK_IDS.filter((id) => PRANK_TIERS[id] === tier);

/** Тасование Фишера — Йетса на инъецированном random. */
const shuffle = <T>(items: readonly T[], random: () => number): readonly T[] => {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = shuffled[i];
    const b = shuffled[j];
    // Защита от noUncheckedIndexedAccess: индексы заведомо в границах.
    if (a !== undefined && b !== undefined) {
      shuffled[i] = b;
      shuffled[j] = a;
    }
  }

  return shuffled;
};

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

/**
 * Тянет верхнюю карту. Если тянуть нечего — отработанные перетасовываются
 * и становятся новой колодой (§9, SHOP-07).
 *
 * null означает, что карт нет вообще: все они разошлись по витринам команд.
 * При трёх и более картах в категории и двух командах это невозможно, но тип
 * честнее скрытого предположения — вызывающий просто оставит прежнюю карту.
 */
export const drawPrank = (deck: PrankDeck, random: () => number): PrankDraw | null => {
  const source = deck.draw.length > 0 ? deck.draw : shuffle(deck.discard, random);
  const isReshuffled = deck.draw.length === 0;

  const [drawnId, ...rest] = source;

  if (drawnId === undefined) return null;

  return {
    prank: prankById(drawnId),
    deck: {
      draw: rest,
      discard: isReshuffled ? [] : deck.discard,
    },
  };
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
 * Карта для слота. Если колода пуста и сбрасывать нечего, категория
 * собирается заново из каталога: в игре это недостижимо (все 11 карт всегда
 * лежат в колоде, в сбросе или в чьей-то витрине — см. returnPrankOfferToDecks),
 * но молча вернуть «нет карты» витрина не может, ей нужно ровно три.
 */
const drawForSlot = (deck: PrankDeck, tier: PrankTier, random: () => number): PrankDraw => {
  const drawn = drawPrank(deck, random);

  if (drawn !== null) return drawn;

  const [firstId, ...rest] = shuffle(pranksByTier(tier), random);

  if (firstId === undefined) throw new Error(`Каталог пакостей пуст: категория ${tier}`);

  return { prank: prankById(firstId), deck: { draw: rest, discard: [] } };
};

/** §9, SHOP-02: витрина — по одной случайной карте каждой категории. */
export const createPrankOffer = (decks: PrankDecks, random: () => number): PrankOfferDraw => {
  const first = drawForSlot(decks[1], 1, random);
  const second = drawForSlot(decks[2], 2, random);
  const third = drawForSlot(decks[3], 3, random);

  return {
    offer: { 1: first.prank, 2: second.prank, 3: third.prank },
    decks: { 1: first.deck, 2: second.deck, 3: third.deck },
  };
};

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
  3: discardPrank(decks[3], offer[3].id),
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
  | 'LETTERS_REQUIRED';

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
};

/**
 * §6 экран 2, EXPL-06/07: можно ли разминировать прямо сейчас. `null` —
 * препятствий нет.
 *
 * Отдельно от `buyDisarm`, потому что состояние кнопки нужно **до** нажатия:
 * повторять здесь цену, раунд и «одно за ход» значило бы завести второй
 * источник правил §9 в экране.
 */
export const canDisarm = ({
  balance,
  round,
  gameMode,
  hasDisarmed,
  bombCount,
}: DisarmInput): PurchaseError | null => {
  if (round < GameConfig.modes[gameMode].unlocksAtRound.disarm) return 'LOCKED_UNTIL_ROUND';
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
export const shopCartTotal = (cart: ShopCart, offer: PrankOffer): number =>
  (cart.prank === null ? 0 : prankPrice(offer[cart.prank.tier])) +
  cart.extraMines * GameConfig.extraMinePrice;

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

  return canBuyPrank({
    prank: context.offer[tier],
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

  if (letters.length !== requiredLetterCount(context.offer[tier].id)) {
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

    const bought = buyPrank({
      prank: context.offer[cart.prank.tier],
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
