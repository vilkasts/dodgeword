/**
 * Тасование колод (§9 пакости, §10 подвохи финала). Отдельный модуль, потому
 * что колоды живут в разных файлах, а магазин сам зависит от правил финала —
 * держать тасование в магазине значило бы замкнуть импорты в круг.
 */

/** Тасование Фишера — Йетса на инъецированном random. */
export const shuffle = <T>(items: readonly T[], random: () => number): readonly T[] => {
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
