/**
 * Раскладка мин вокруг карточки слова (§6 экран 2, правила 1.39, 1.40).
 *
 * «Вразнобой» — только сдвиги и наклоны: слоты заготовлены, а не выпадают
 * случайно, иначе рано или поздно две мины встали бы друг на друга или на
 * штамп. Номера идут по часовой стрелке от левого верхнего угла — мину №4
 * находят сразу. Раскладка одна и та же при каждой перерисовке и после паузы.
 *
 * Слот задан от края карточки, а не в пикселях экрана: карточка тянется по
 * ширине телефона (узкие экраны, 6.25) и растёт с длинным словом, а мины
 * должны остаться у её краёв. Доля вдоль края и вынос центра мины наружу.
 *
 * Правила 1.40: мины смело налезают на карточку. Вынос — 2…12, то есть мина 48
 * заходит на карточку на 12…22 px: внутренний отступ карточки (24 по бокам, 32
 * сверху и снизу при высоте 112) слово не задевает. Внизу вынос не больше 12: снизу
 * от карточки у сцены 40 px запаса (`pb-10`), и выбранная мина 56 не должна выйти за
 * него; до кнопки разминирования ещё зазор 12 (6.31.1). Слота под штампом «секретно!» нет: штамп свисает с карточки на 14 px и
 * закрывает любую мину с малым выносом (борд финала: мина №5), а вынос 38 не
 * оставлял места кнопке. Проверено расчётом по числу мин 1…11 и ширине карточки
 * 200 и 270: штамп не задет, расстояние между центрами соседних мин не меньше 43.
 */

type Edge = 'top' | 'right' | 'bottom' | 'left';

type MineSlot = {
  edge: Edge;
  /** Доля вдоль края: 0 — левый/верхний конец, 1 — правый/нижний. */
  along: number;
  /** На сколько центр мины вынесен наружу от края, px. */
  out: number;
  /** Наклон мины, градусы. */
  rotateDeg: number;
};

/** По часовой стрелке от левого верхнего угла; правый нижний угол — штамп «секретно!». */
const SLOTS: readonly MineSlot[] = [
  { edge: 'top', along: 0.01, out: 4, rotateDeg: -8 },
  { edge: 'top', along: 0.32, out: 8, rotateDeg: 5 },
  { edge: 'top', along: 0.64, out: 2, rotateDeg: -4 },
  { edge: 'top', along: 0.95, out: 6, rotateDeg: 7 },
  { edge: 'right', along: 0.32, out: 6, rotateDeg: -6 },
  { edge: 'right', along: 0.72, out: 8, rotateDeg: 4 },
  { edge: 'bottom', along: 1.06, out: 12, rotateDeg: -5 },
  { edge: 'bottom', along: 0.36, out: 10, rotateDeg: -3 },
  { edge: 'bottom', along: 0.08, out: 12, rotateDeg: 6 },
  { edge: 'left', along: 0.78, out: 6, rotateDeg: -7 },
  { edge: 'left', along: 0.36, out: 8, rotateDeg: 3 },
];

/** Округление к ближайшему слоту: 6 мин встают через один, 3 — через три. */
const HALF = 0.5;

/** Прямоугольник карточки внутри сцены, px. */
export type CardFrame = { left: number; top: number; width: number; height: number };

export type MinePlacement = { centerX: number; centerY: number; rotateDeg: number };

/**
 * Слоты под `count` мин — равномерно по кругу, чтобы три мины не сбились в
 * верхний ряд, а девять не оставили пустую сторону. Больше одиннадцати не
 * бывает (норма 7 + докупка 2 + «Мин +2» в финале = 11), но и тогда слоты
 * просто пойдут по второму кругу, а не упадут.
 */
const slotsFor = (count: number): readonly MineSlot[] =>
  Array.from(
    { length: count },
    (_, index) => SLOTS[Math.floor((index * SLOTS.length) / count + HALF) % SLOTS.length],
  ).filter((slot): slot is MineSlot => slot !== undefined);

const centerOf = ({ edge, along, out }: MineSlot, card: CardFrame): [number, number] => {
  const right = card.left + card.width;
  const bottom = card.top + card.height;

  switch (edge) {
    case 'top':
      return [card.left + card.width * along, card.top - out];
    case 'right':
      return [right + out, card.top + card.height * along];
    case 'bottom':
      return [card.left + card.width * along, bottom + out];
    case 'left':
      return [card.left - out, card.top + card.height * along];
  }
};

/** Где стоит каждая мина: индекс в ответе — индекс мины (номер − 1). */
export const placeMines = (count: number, card: CardFrame): readonly MinePlacement[] =>
  slotsFor(count).map((slot) => {
    const [centerX, centerY] = centerOf(slot, card);

    return { centerX, centerY, rotateDeg: slot.rotateDeg };
  });
