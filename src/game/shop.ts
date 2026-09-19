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
 */

import type { Curse, CurseDeck, CurseDecks, CurseId, CurseTier } from './types';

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
