import type { FC } from 'react';
import { Line, Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type StampFrameProps = {
  width: number;
  height: number;
};

/**
 * Рамка резиновой печати. Рисуется вручную кривыми с неровностями, а не
 * прямоугольником с радиусом: ровная рамка читается как элемент интерфейса,
 * а печать должна выглядеть оттиском на бумаге.
 *
 * Пробелы в оттиске — короткие штрихи цветом фона поверх рамки: так делают
 * настоящие печати, где краска легла не везде.
 */
const VIEW_BOX = { width: 240, height: 96 };
const OUTER_STROKE = 5;
const INNER_STROKE = 2;
const GAP_STROKE = 7;

// Внешняя рамка: стороны слегка «дышат», углы неодинаковые.
const OUTER =
  'M12 16 C60 9 108 14 156 10 C186 8 214 13 229 11 C233 33 230 55 231 78 C190 87 140 79 96 84 C64 88 34 82 11 84 C7 60 14 38 12 16 Z';
// Внутренняя тонкая линия — двойной кант, как на канцелярских печатях.
const INNER =
  'M22 24 C64 19 106 23 150 20 C176 18 204 22 219 21 C222 37 220 53 221 70 C186 77 142 71 102 75 C74 78 44 73 22 75 C19 56 24 40 22 24 Z';

// Места, где «краска не легла». Значения подобраны на глаз, не случайные:
// случайные пробелы при каждом рендере выглядели бы как мерцание.
const GAPS = [
  { x1: 58, y1: 8, x2: 74, y2: 14 },
  { x1: 228, y1: 40, x2: 234, y2: 54 },
  { x1: 118, y1: 79, x2: 136, y2: 84 },
  { x1: 9, y1: 46, x2: 15, y2: 60 },
];

export const StampFrame: FC<StampFrameProps> = ({ width, height }) => (
  <Svg
    fill="none"
    height={height}
    stroke={SVG_COLORS['leaf-deep']}
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox={`0 0 ${VIEW_BOX.width} ${VIEW_BOX.height}`}
    width={width}
  >
    <Path d={OUTER} strokeWidth={OUTER_STROKE} />
    <Path d={INNER} strokeWidth={INNER_STROKE} />
    {GAPS.map((gap) => (
      <Line
        key={`${gap.x1}-${gap.y1}`}
        stroke={SVG_COLORS.butter}
        strokeWidth={GAP_STROKE}
        x1={gap.x1}
        x2={gap.x2}
        y1={gap.y1}
        y2={gap.y2}
      />
    ))}
  </Svg>
);
