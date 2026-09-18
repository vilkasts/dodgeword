import type { FC } from 'react';
import { Circle, Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type BombIconProps = {
  size?: number;
};

// Геометрия — из борда Style канваса.
const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2.5;
const BODY = { cx: '10', cy: '14', r: '7' };
const FUSE = 'M14.8 8.6 L17 6.2';
const SPARK = 'M17 6.2 C 18 5.2, 19.6 5.2, 20.4 6';

// Бомба по DESIGN.md всегда томатная — это семантика опасности, не тема.
export const BombIcon: FC<BombIconProps> = ({ size = VIEW_BOX_SIZE }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.tomato}
    strokeLinecap="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    width={size}
  >
    <Circle cx={BODY.cx} cy={BODY.cy} r={BODY.r} />
    <Path d={FUSE} />
    <Path d={SPARK} />
  </Svg>
);
