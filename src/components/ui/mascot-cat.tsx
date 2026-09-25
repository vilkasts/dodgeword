import type { FC } from 'react';
import { Svg } from 'react-native-svg';

import { CAT_EMOTIONS, CAT_VIEW_BOX } from './mascot-cat-shapes';
import type { CatEmotion } from './mascot-cat-shapes';
import { SVG_COLORS } from './svg-colors';
import { renderSvgShape } from './svg-shape';
import type { SvgShape } from './svg-shape';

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

type CatDrawingProps = {
  shapes: readonly SvgShape[];
  /** Что нарисовано: при смене рисунок пересоздаётся целиком (PLAN 6.23). */
  drawingKey: string;
  size: number;
  testID?: string;
};

/**
 * Холст кота 2.0 с любыми фигурами того же стиля: эмоции маскота и морды,
 * которые живут в одном месте (испуг в заставке главного экрана).
 */
export const CatDrawing: FC<CatDrawingProps> = ({ shapes, drawingKey, size, testID }) => (
  <Svg
    key={drawingKey}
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
    {shapes.map(renderSvgShape)}
  </Svg>
);

/**
 * Кот-маскот 2.0 с эмоциями (DESIGN.md «Кот-маскот»): реакция экрана на то,
 * что происходит в игре. Рисунки перенесены из превью как есть — правка кота
 * делается там, а не здесь. Он же у логотипа и в заставке главного (6.24).
 */
export const MascotCat: FC<MascotCatProps> = ({ emotion, size = DEFAULT_SIZE, testID }) => (
  <CatDrawing drawingKey={emotion} shapes={CAT_EMOTIONS[emotion]} size={size} testID={testID} />
);
