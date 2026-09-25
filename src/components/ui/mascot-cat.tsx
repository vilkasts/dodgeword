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
/** Окно рисунка: x, y, ширина, высота в координатах холста. */
type CatViewBox = { x: number; y: number; width: number; height: number };

const HALF_STROKE = STROKE_WIDTH / 2;

/**
 * Чернила спокойного кота без обводки (замерено getBBox): усы 9…55 по
 * ширине, от кончиков ушей 8 до низа головы 55 по высоте.
 */
const CALM_INK = { left: 9, top: 8, right: 55, bottom: 55 };

/**
 * Окно по контуру спокойного кота — без полей холста, которые нужны другим
 * эмоциям под реквизит (колпак, будильник); половина обводки — внутри окна.
 */
export const CALM_INK_BOX: CatViewBox = {
  x: CALM_INK.left - HALF_STROKE,
  y: CALM_INK.top - HALF_STROKE,
  width: CALM_INK.right - CALM_INK.left + STROKE_WIDTH,
  height: CALM_INK.bottom - CALM_INK.top + STROKE_WIDTH,
};

type CatDrawingProps = {
  shapes: readonly SvgShape[];
  /** Что нарисовано: при смене рисунок пересоздаётся целиком (PLAN 6.23). */
  drawingKey: string;
  size: number;
  /** Окно рисунка; по умолчанию — весь холст кота 2.0. */
  viewBox?: CatViewBox;
  testID?: string;
};

/**
 * Холст кота 2.0 с любыми фигурами того же стиля: эмоции маскота и морды,
 * которые живут в одном месте (испуг в заставке главного экрана).
 */
export const CatDrawing: FC<CatDrawingProps> = ({
  shapes,
  drawingKey,
  size,
  viewBox = CAT_VIEW_BOX,
  testID,
}) => (
  <Svg
    key={drawingKey}
    fill={NO_FILL}
    height={(size * viewBox.height) / viewBox.width}
    stroke={SVG_COLORS.ink}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={STROKE_WIDTH}
    testID={testID}
    viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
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
