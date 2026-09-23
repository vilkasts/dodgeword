import type { FC } from 'react';
import { Circle, Ellipse, Path, Svg } from 'react-native-svg';

import { ANIMAL_SHAPES, ANIMAL_VIEW_BOX_SIZE } from './animal-shapes';
import type { AnimalShape, AnimalShapeStyle } from './animal-shapes';
import { SVG_COLORS } from './svg-colors';

type AnimalIconProps = {
  /** Английский идентификатор зверя: `whale`, `hedgehog` (§4 п.1). */
  animalId: string;
  size?: number;
  testID?: string;
};

const STROKE_WIDTH = 2.5;
const NO_FILL = 'none';

/**
 * Свойства фигуры поверх общих настроек иконки. Не заданные не передаются
 * вовсе — тогда фигура наследует обводку `ink` 2.5 от `Svg`, как в превью.
 */
const styleProps = (shape: AnimalShapeStyle) => ({
  fill: shape.fill ?? NO_FILL,
  ...(shape.stroke !== undefined && { stroke: shape.stroke }),
  ...(shape.strokeWidth !== undefined && { strokeWidth: shape.strokeWidth }),
  ...(shape.strokeDasharray !== undefined && { strokeDasharray: [...shape.strokeDasharray] }),
  ...(shape.strokeLinecap !== undefined && { strokeLinecap: shape.strokeLinecap }),
});

const renderShape = (shape: AnimalShape, index: number) => {
  if (shape.kind === 'circle') {
    return <Circle cx={shape.cx} cy={shape.cy} key={index} r={shape.r} {...styleProps(shape)} />;
  }

  if (shape.kind === 'ellipse') {
    return (
      <Ellipse
        cx={shape.cx}
        cy={shape.cy}
        key={index}
        // Поворот вокруг центра — то же, что `rotate(a cx cy)` в превью.
        {...(shape.rotation !== undefined && {
          rotation: shape.rotation,
          originX: shape.cx,
          originY: shape.cy,
        })}
        rx={shape.rx}
        ry={shape.ry}
        {...styleProps(shape)}
      />
    );
  }

  return <Path d={shape.d} key={index} {...styleProps(shape)} />;
};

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
      {shapes.map(renderShape)}
    </Svg>
  );
};
