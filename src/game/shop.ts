/**
 * Магазин усложнений: каталог и колоды (§9).
 *
 * Колода работает как набор слов (§14): вытянутая карта в колоду не
 * возвращается — она лежит в витрине команды, пока её не купят; купленная
 * уходит в отработанные (`discard`). Когда тянуть больше нечего, отработанные
 * перетасовываются обратно.
 *
 * Весь недетерминизм инъецируется: `random` приходит аргументом (ARCHITECTURE §3).
 *
 * Сверено с сидом (прогон 2026-09-19):
 *   §9       каталог — 12 карт, по 4 в категории, цена = категория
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
 *   TRAP-09  поля «Водоём», пусто, пусто, « Пляж » → мины №1 «водоём», №2 «пляж»
 *   JUDGE-02 касание снятой мины ход не меняет; живой — BOMB_HIT
 *   INV      чистый ход молчит; снят №9 → UNKNOWN_DISARMED_BOMB;
 *            подрыв на снятой → UNKNOWN_BOMB_HIT
 */

import { GameConfig } from './config';
import type {
  ActiveCurse,
  Curse,
  CurseDeck,
  CurseDecks,
  CurseId,
  CurseOffer,
  CurseTier,
} from './types';

/**
 * Категория каждой карты (§9, таблица). Mapped-тип по CurseId обязывает
 * перечислить все карты: новая карта без категории не соберётся.
 */
const CURSE_TIERS: { [Id in CurseId]: CurseTier } = {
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
  THREE_GUESSES: 3,
  ONE_WORD_HINTS: 3,
  SILENT_START: 3,
  TWO_LETTERS: 3,
};

/** Ключи CURSE_TIERS — это ровно CurseId, отсюда приведение типа. */
const ALL_CURSE_IDS = Object.keys(CURSE_TIERS) as readonly CurseId[];

/** §9: порядок категорий в витрине — от дешёвой к дорогой. */
export const CURSE_TIERS_ORDER: readonly CurseTier[] = [1, 2, 3];

/** §9: цена усложнения в очках равна номеру категории. */
export const cursePrice = (curse: Curse): number => curse.tier;

export const curseById = (id: CurseId): Curse => ({ id, tier: CURSE_TIERS[id] });

/** Полный каталог из двенадцати карт (§9). */
export const CURSE_CATALOGUE: readonly Curse[] = ALL_CURSE_IDS.map(curseById);

export const cursesByTier = (tier: CurseTier): readonly CurseId[] =>
  ALL_CURSE_IDS.filter((id) => CURSE_TIERS[id] === tier);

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

export const createCurseDeck = (tier: CurseTier, random: () => number): CurseDeck => ({
  draw: shuffle(cursesByTier(tier), random),
  discard: [],
});

/** §9: колоды всех трёх категорий; живут в рамках вечера. */
export const createCurseDecks = (random: () => number): CurseDecks => ({
  1: createCurseDeck(1, random),
  2: createCurseDeck(2, random),
  3: createCurseDeck(3, random),
});

export type CurseDraw = {
  curse: Curse;
  /** Колода уже без вытянутой карты и, если понадобилось, с перетасованным сбросом. */
  deck: CurseDeck;
};

/**
 * Тянет верхнюю карту. Если тянуть нечего — отработанные перетасовываются
 * и становятся новой колодой (§9, SHOP-07).
 *
 * null означает, что карт нет вообще: все они разошлись по витринам команд.
 * При четырёх картах в категории и двух командах это невозможно, но тип
 * честнее скрытого предположения — вызывающий просто оставит прежнюю карту.
 */
export const drawCurse = (deck: CurseDeck, random: () => number): CurseDraw | null => {
  const source = deck.draw.length > 0 ? deck.draw : shuffle(deck.discard, random);
  const isReshuffled = deck.draw.length === 0;

  const [drawnId, ...rest] = source;

  if (drawnId === undefined) return null;

  return {
    curse: curseById(drawnId),
    deck: {
      draw: rest,
      discard: isReshuffled ? [] : deck.discard,
    },
  };
};

/** §9: купленная карта уходит в отработанные и вернётся только после перетасовки. */
export const discardCurse = (deck: CurseDeck, id: CurseId): CurseDeck => ({
  draw: deck.draw,
  discard: [...deck.discard, id],
});

// ─── Витрина команды (§9 «Витрина и колоды») ─────────────────────────────

export type CurseOfferDraw = {
  offer: CurseOffer;
  /** Колоды общие для вечера, поэтому возвращаются изменёнными. */
  decks: CurseDecks;
};

/**
 * Карта для слота. Если колода пуста и сбрасывать нечего, категория
 * собирается заново из каталога: в игре это недостижимо (все 12 карт всегда
 * лежат в колоде, в сбросе или в чьей-то витрине — см. returnCurseOfferToDecks),
 * но молча вернуть «нет карты» витрина не может, ей нужно ровно три.
 */
const drawForSlot = (deck: CurseDeck, tier: CurseTier, random: () => number): CurseDraw => {
  const drawn = drawCurse(deck, random);

  if (drawn !== null) return drawn;

  const [firstId, ...rest] = shuffle(cursesByTier(tier), random);

  if (firstId === undefined) throw new Error(`Каталог усложнений пуст: категория ${tier}`);

  return { curse: curseById(firstId), deck: { draw: rest, discard: [] } };
};

/** §9, SHOP-02: витрина — по одной случайной карте каждой категории. */
export const createCurseOffer = (decks: CurseDecks, random: () => number): CurseOfferDraw => {
  const first = drawForSlot(decks[1], 1, random);
  const second = drawForSlot(decks[2], 2, random);
  const third = drawForSlot(decks[3], 3, random);

  return {
    offer: { 1: first.curse, 2: second.curse, 3: third.curse },
    decks: { 1: first.deck, 2: second.deck, 3: third.deck },
  };
};

/**
 * §9, SHOP-06: пополняется **только** слот купленной карты, к следующему ходу
 * команды. Остальные слоты не трогаются — некупленные карты остаются в витрине
 * между раундами, и «Пропустить» витрину не меняет (SHOP-10).
 */
export const refillCurseOfferSlot = (
  offer: CurseOffer,
  decks: CurseDecks,
  tier: CurseTier,
  random: () => number,
): CurseOfferDraw => {
  const drawn = drawForSlot(decks[tier], tier, random);

  return {
    offer: { ...offer, [tier]: drawn.curse },
    decks: { ...decks, [tier]: drawn.deck },
  };
};

/**
 * Возвращает карты витрины в отработанные — вызывается при закрытии партии.
 *
 * §9: витрина живёт партию, по её окончании карты уходят в отработанные, и
 * §12 требует, чтобы все 12 карт вечера всегда были учтены — в колоде, в
 * отработанных или в чьей-то витрине.
 *
 * Без возврата карты утекали бы навсегда: за две партии две команды вынимают
 * из категории все четыре карты, и третьей партии тянуть уже нечего.
 */
export const returnCurseOfferToDecks = (offer: CurseOffer, decks: CurseDecks): CurseDecks => ({
  1: discardCurse(decks[1], offer[1].id),
  2: discardCurse(decks[2], offer[2].id),
  3: discardCurse(decks[3], offer[3].id),
});

// ─── Покупки (§9 «Прочие покупки», §8, §12) ──────────────────────────────

/** Причина отказа; текст подбирает UI через i18next, как в traps.ts. */
export type PurchaseError =
  | 'NOT_ENOUGH_POINTS'
  | 'CURSE_ALREADY_BOUGHT'
  | 'EXTRA_TRAPS_LIMIT'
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
 * покупка за ход — CURSE_ALREADY_BOUGHT), SHOP-05 (1 буква для
 * FORBIDDEN_LETTER, 2 для TWO_LETTERS, пусто — LETTERS_REQUIRED),
 * SHOP-08 (3 → 2 → 1, третья докупка — EXTRA_TRAPS_LIMIT),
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
export const requiredLetterCount = (id: CurseId): number => {
  if (id === 'FORBIDDEN_LETTER') return GameConfig.curseParams.forbiddenLetterCount;
  if (id === 'TWO_LETTERS') return GameConfig.curseParams.twoLettersCount;

  return 0;
};

export type CursePurchaseInput = {
  curse: Curse;
  /** Выбранные буквы для FORBIDDEN_LETTER/TWO_LETTERS, иначе пусто (SHOP-05). */
  letters: readonly string[];
  balance: number;
  round: number;
  /** §9: не больше одного усложнения за ход. */
  hasBoughtCurse: boolean;
};

export type CursePurchase = {
  activeCurse: ActiveCurse;
  price: number;
  /** §8: списывается сразу и не возвращается, чем бы ход ни кончился. */
  balanceAfter: number;
};

/**
 * §9, SHOP-09: можно ли вообще покупать эту карту — всё, кроме выбора букв.
 * Отдельно от buyCurse, потому что кнопка «Купить» активна **до** того, как
 * буквы выбраны: сначала нажимают её, и только потом появляется выбор.
 * null — препятствий нет.
 */
export const canBuyCurse = ({
  curse,
  balance,
  round,
  hasBoughtCurse,
}: Omit<CursePurchaseInput, 'letters'>): PurchaseError | null => {
  if (round < GameConfig.unlocksAtRound.shop) return 'LOCKED_UNTIL_ROUND';
  if (hasBoughtCurse) return 'CURSE_ALREADY_BOUGHT';
  if (cursePrice(curse) > balance) return 'NOT_ENOUGH_POINTS';

  return null;
};

/** §9, SHOP-04/05/09: покупка усложнения. */
export const buyCurse = ({
  curse,
  letters,
  balance,
  round,
  hasBoughtCurse,
}: CursePurchaseInput): PurchaseResult<CursePurchase> => {
  const blocked = canBuyCurse({ curse, balance, round, hasBoughtCurse });

  if (blocked !== null) return refuse(blocked);

  const price = cursePrice(curse);

  if (letters.length !== requiredLetterCount(curse.id)) return refuse('LETTERS_REQUIRED');

  return {
    isAllowed: true,
    purchase: {
      activeCurse: { curse, letters },
      price,
      balanceAfter: balance - price,
    },
  };
};

export type ExtraTrapInput = {
  balance: number;
  /** Сколько полей уже докуплено в этом ходу. */
  extraTraps: number;
  round: number;
};

export type SimplePurchase = {
  price: number;
  balanceAfter: number;
};

/** §9, SHOP-08: докупка одного поля ловушки, до maxExtraTraps за ход. */
export const buyExtraTrap = ({
  balance,
  extraTraps,
  round,
}: ExtraTrapInput): PurchaseResult<SimplePurchase> => {
  if (round < GameConfig.unlocksAtRound.shop) return refuse('LOCKED_UNTIL_ROUND');
  if (extraTraps >= GameConfig.maxExtraTraps) return refuse('EXTRA_TRAPS_LIMIT');

  const price = GameConfig.extraTrapPrice;

  if (price > balance) return refuse('NOT_ENOUGH_POINTS');

  return { isAllowed: true, purchase: { price, balanceAfter: balance - price } };
};

export type DisarmInput = {
  balance: number;
  round: number;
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
  hasDisarmed,
  bombCount,
}: DisarmInput): PurchaseError | null => {
  if (round < GameConfig.unlocksAtRound.disarm) return 'LOCKED_UNTIL_ROUND';
  if (hasDisarmed) return 'ALREADY_DISARMED';
  // Раньше очков: без мин экран говорит «нечего», а не «не хватает» (EXPL-08).
  if (bombCount === 0) return 'NOTHING_TO_DISARM';
  if (bombCount <= BOMBS_LEFT_AFTER_DISARM) return 'LAST_BOMB';
  if (GameConfig.disarmPrice > balance) return 'NOT_ENOUGH_POINTS';

  return null;
};

/**
 * §6 экран 2, §9: разминирование покупает объясняющая команда, с 4-го раунда.
 * Живёт здесь, а не в автомате хода: проверки те же, что у остальных покупок.
 */
export const buyDisarm = (input: DisarmInput): PurchaseResult<SimplePurchase> => {
  const { balance } = input;
  const blocked = canDisarm(input);

  if (blocked !== null) return refuse(blocked);

  const price = GameConfig.disarmPrice;

  return { isAllowed: true, purchase: { price, balanceAfter: balance - price } };
};
