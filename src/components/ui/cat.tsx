import type { FC } from 'react';
import { Circle, Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type CatProps = {
  size?: number;
};

// Геометрия — из макета Main канваса (DESIGN.md «Кот-маскот»).
const VIEW_BOX_SIZE = 64;
const STROKE_WIDTH = 2.5;
const EAR_LEFT = 'M17 27 L13 10 L27 20';
const EAR_RIGHT = 'M47 27 L51 10 L37 20';
const HEAD = { cx: '32', cy: '37', r: '18' };
const EYE_WINK = 'M24 35 q3 3 6 0';
const EYE_OPEN = { cx: '41', cy: '34', r: '1.8' };
const MOUTH = 'M29 43 q3 3 6 0';
const WHISKER_LEFT = 'M10 38 L20 40';
const WHISKER_RIGHT = 'M54 38 L44 40';

/**
 * Подмигивающий кот главного экрана. Остальные эмоции (закрыл глаза лапами,
 * ошарашенный, в колпаке) появятся вместе со своими экранами — DESIGN.md
 * описывает их как слоты, а не как готовый набор.
 */
export const Cat: FC<CatProps> = ({ size = VIEW_BOX_SIZE }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.ink}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    width={size}
  >
    <Path d={EAR_LEFT} />
    <Path d={EAR_RIGHT} />
    <Circle cx={HEAD.cx} cy={HEAD.cy} fill={SVG_COLORS.card} r={HEAD.r} />
    <Path d={EYE_WINK} />
    <Circle cx={EYE_OPEN.cx} cy={EYE_OPEN.cy} fill={SVG_COLORS.ink} r={EYE_OPEN.r} />
    <Path d={MOUTH} />
    <Path d={WHISKER_LEFT} />
    <Path d={WHISKER_RIGHT} />
  </Svg>
);
