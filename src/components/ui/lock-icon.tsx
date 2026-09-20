import type { FC } from 'react';
import { Path, Rect, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type LockIconProps = {
  size?: number;
};

const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2;
const BODY = { x: 4.5, y: 10.5, width: 15, height: 10, rx: 3 };
/** Дужка сидит на корпусе и чуть кривовата — замок нарисован, а не вычерчен. */
const SHACKLE = 'M8.5 10.5 V7.5 a3.6 3.6 0 0 1 7 -0.2 V10.5';

/** Замок на закрытом до покупки пункте (§14.1). */
export const LockIcon: FC<LockIconProps> = ({ size = VIEW_BOX_SIZE }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.cocoa}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    width={size}
  >
    <Path d={SHACKLE} />
    <Rect
      fill={SVG_COLORS.peach}
      height={BODY.height}
      rx={BODY.rx}
      width={BODY.width}
      x={BODY.x}
      y={BODY.y}
    />
  </Svg>
);
