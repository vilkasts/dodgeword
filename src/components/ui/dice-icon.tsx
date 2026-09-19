import type { FC } from 'react';
import { Circle, Rect, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type DiceIconProps = {
  size?: number;
};

// Геометрия — из макета TeamName канваса.
const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2;
const PIP_RADIUS = 1.4;
const PIPS = [
  { cx: 9, cy: 9 },
  { cx: 15, cy: 9 },
  { cx: 9, cy: 15 },
  { cx: 15, cy: 15 },
];

/** Кубик: «крутануть ещё раз» и переброс имени игрока (§4). */
export const DiceIcon: FC<DiceIconProps> = ({ size = VIEW_BOX_SIZE }) => (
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
    <Rect height="16" rx="4" width="16" x="4" y="4" />
    {PIPS.map((pip) => (
      <Circle
        cx={pip.cx}
        cy={pip.cy}
        fill={SVG_COLORS.ink}
        key={`${pip.cx}-${pip.cy}`}
        r={PIP_RADIUS}
      />
    ))}
  </Svg>
);
