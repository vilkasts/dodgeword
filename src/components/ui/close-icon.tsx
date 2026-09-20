import type { FC } from 'react';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type CloseIconProps = {
  size?: number;
};

const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2.5;
/** Две черты крест-накрест, чуть не доходящие до углов — росчерк, не символ. */
const FIRST = 'M6.5 6.5 L17.5 17.5';
const SECOND = 'M17.5 6.5 L6.5 17.5';

/** Крестик «закрыть». */
export const CloseIcon: FC<CloseIconProps> = ({ size = VIEW_BOX_SIZE }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.ink}
    strokeLinecap="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    width={size}
  >
    <Path d={FIRST} />
    <Path d={SECOND} />
  </Svg>
);
