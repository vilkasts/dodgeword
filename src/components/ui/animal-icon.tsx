import type { FC } from 'react';
import { Svg } from 'react-native-svg';

import { ANIMAL_INK_CENTER_Y } from './animal-ink';
import { ANIMAL_SHAPES, ANIMAL_VIEW_BOX_SIZE } from './animal-shapes';
import { SVG_COLORS } from './svg-colors';
import { renderSvgShape } from './svg-shape';

type AnimalIconProps = {
  /** Английский идентификатор зверя: `whale`, `hedgehog` (§4 п.1). */
  animalId: string;
  size?: number;
  /**
   * Середина рисунка — на середине квадрата. Нужна там, где звери стоят в одну
   * строку друг с другом: рисунки лежат в квадрате неравно (у лисы центр
   * чернил на 29 из 64, у лемура на 36), и выровненные коробки дают звери на
   * разной высоте. Одиночному зверю не нужна — его и так ставят по коробке.
   */
  isInkCentered?: boolean;
  testID?: string;
};

const STROKE_WIDTH = 2.5;
const NO_FILL = 'none';
const HALF_VIEW_BOX = ANIMAL_VIEW_BOX_SIZE / 2;

/**
 * Зверь названия команды. Неизвестный идентификатор — не ошибка: список
 * названий пополняется данными (`assets/team-names.json`), и новое слово
 * появится там раньше, чем для него нарисуют иконку. В этом случае места
 * иконка не занимает.
 *
 * `key={animalId}` на рисунке: барабан переиспользует ячейки, и без ключа
 * фигура №N прежнего зверя получала бы свойства нового, а отсутствующие у
 * нового (пунктир хвоста лемура, поворот эллипса) нативная сторона оставляла
 * прежними — пунктирный осьминог, съехавший глаз ламы (PLAN 6.23).
 */
export const AnimalIcon: FC<AnimalIconProps> = ({
  animalId,
  size = ANIMAL_VIEW_BOX_SIZE,
  isInkCentered = false,
  testID,
}) => {
  const shapes = ANIMAL_SHAPES[animalId];

  if (shapes === undefined) return null;

  // Сдвигается окно, а не рисунок: viewBox, опущенный на разницу центров,
  // ставит середину чернил на середину квадрата. Рисунки не выше 64, поэтому
  // после центровки целиком помещаются в окно — ничего не срезается.
  const inkCenter = isInkCentered
    ? (ANIMAL_INK_CENTER_Y[animalId] ?? HALF_VIEW_BOX)
    : HALF_VIEW_BOX;
  const viewBoxY = inkCenter - HALF_VIEW_BOX;

  return (
    <Svg
      key={animalId}
      fill={NO_FILL}
      height={size}
      stroke={SVG_COLORS.ink}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={STROKE_WIDTH}
      testID={testID}
      viewBox={`0 ${viewBoxY} ${ANIMAL_VIEW_BOX_SIZE} ${ANIMAL_VIEW_BOX_SIZE}`}
      width={size}
    >
      {shapes.map(renderSvgShape)}
    </Svg>
  );
};
