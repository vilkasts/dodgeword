/**
 * Раскладка мин вокруг карточки слова (§6 экран 2, правила 1.39).
 *
 * «Вразнобой» — только сдвиги и наклоны: слоты заготовлены, а не выпадают
 * случайно, иначе рано или поздно две мины встали бы друг на друга или на
 * штамп. Номера идут по часовой стрелке от левого верхнего угла — мину №4
 * находят сразу. Раскладка одна и та же при каждой перерисовке и после паузы.
 *
 * Слот задан от края карточки, а не в пикселях экрана: карточка тянется по
 * ширине телефона (узкие экраны, 6.25) и растёт с длинным словом, а мины
 * должны остаться у её краёв. Числа сняты с макета `ExplainerV3*` (карточка
 * 242×104 на сцене 342): доля вдоль края и вынос центра мины наружу.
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
  { edge: 'top', along: 0.01, out: 20, rotateDeg: -8 },
  { edge: 'top', along: 0.32, out: 26, rotateDeg: 5 },
  { edge: 'top', along: 0.64, out: 16, rotateDeg: -4 },
  { edge: 'top', along: 0.95, out: 24, rotateDeg: 7 },
  { edge: 'right', along: 0.31, out: 22, rotateDeg: -6 },
  { edge: 'right', along: 0.77, out: 24, rotateDeg: 4 },
  { edge: 'bottom', along: 1.06, out: 32, rotateDeg: -5 },
  { edge: 'bottom', along: 0.73, out: 38, rotateDeg: 8 },
  { edge: 'bottom', along: 0.4, out: 28, rotateDeg: -3 },
  { edge: 'bottom', along: 0.08, out: 36, rotateDeg: 6 },
  { edge: 'left', along: 0.81, out: 20, rotateDeg: -7 },
  { edge: 'left', along: 0.31, out: 22, rotateDeg: 3 },
];

/** Округление к ближайшему слоту: 6 мин встают через один, 3 — через три. */
const HALF = 0.5;

/** Прямоугольник карточки внутри сцены, px. */
export type CardFrame = { left: number; top: number; width: number; height: number };

export type MinePlacement = { centerX: number; centerY: number; rotateDeg: number };

/**
 * Слоты под `count` мин — равномерно по кругу, чтобы три мины не сбились в
 * верхний ряд, а девять не оставили пустую сторону. Больше двенадцати не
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
