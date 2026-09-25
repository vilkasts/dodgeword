import type { FC } from 'react';
import { Svg } from 'react-native-svg';

import { CAT_EMOTIONS, CAT_VIEW_BOX } from './mascot-cat-shapes';
import type { CatEmotion } from './mascot-cat-shapes';
import { SVG_COLORS } from './svg-colors';
import { renderSvgShape } from './svg-shape';

type MascotCatProps = {
  emotion: CatEmotion;
  /** Ширина; высота следует пропорции холста 80×72. */
  size?: number;
  testID?: string;
};

const STROKE_WIDTH = 2.5;
const NO_FILL = 'none';
const DEFAULT_SIZE = 120;
const { x, y, width, height } = CAT_VIEW_BOX;

/**
 * Кот-маскот 2.0 с эмоциями (DESIGN.md «Кот-маскот»): реакция экрана на то,
 * что происходит в игре. Рисунки перенесены из превью как есть — правка кота
 * делается там, а не здесь.
 *
 * Простой кот (`cat.tsx`) остаётся в логотипе и в демке главного экрана:
 * демка подогнана под его геометрию (зрачки, испуг, повороты на изломах).
 */
export const MascotCat: FC<MascotCatProps> = ({ emotion, size = DEFAULT_SIZE, testID }) => (
  <Svg
    // Эмоция сменилась — рисунок новый, без свойств фигур прежней (PLAN 6.23).
    key={emotion}
    fill={NO_FILL}
    height={(size * height) / width}
    stroke={SVG_COLORS.ink}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={STROKE_WIDTH}
    testID={testID}
    viewBox={`${x} ${y} ${width} ${height}`}
    width={size}
  >
    {CAT_EMOTIONS[emotion].map(renderSvgShape)}
  </Svg>
);
