import type { FC } from 'react';
import { Svg } from 'react-native-svg';

import { ANIMAL_SHAPES, ANIMAL_VIEW_BOX_SIZE } from './animal-shapes';
import { SVG_COLORS } from './svg-colors';
import { renderSvgShape } from './svg-shape';

type AnimalIconProps = {
  /** Английский идентификатор зверя: `whale`, `hedgehog` (§4 п.1). */
  animalId: string;
  size?: number;
  testID?: string;
};

const STROKE_WIDTH = 2.5;
const NO_FILL = 'none';

/**
 * Зверь названия команды. Неизвестный идентификатор — не ошибка: список
 * названий пополняется данными (`assets/team-names.json`), и новое слово
 * появится там раньше, чем для него нарисуют иконку. В этом случае места
 * иконка не занимает.
 */
export const AnimalIcon: FC<AnimalIconProps> = ({
  animalId,
  size = ANIMAL_VIEW_BOX_SIZE,
  testID,
}) => {
  const shapes = ANIMAL_SHAPES[animalId];

  if (shapes === undefined) return null;

  return (
    <Svg
      fill={NO_FILL}
      height={size}
      stroke={SVG_COLORS.ink}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={STROKE_WIDTH}
      testID={testID}
      viewBox={`0 0 ${ANIMAL_VIEW_BOX_SIZE} ${ANIMAL_VIEW_BOX_SIZE}`}
      width={size}
    >
      {shapes.map(renderSvgShape)}
    </Svg>
  );
};
