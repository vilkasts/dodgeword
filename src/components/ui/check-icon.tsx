import type { FC } from 'react';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type CheckIconProps = {
  size?: number;
};

const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 3;
const CHECK = 'M4 12.5 L9.5 18 L20 6.5';

/** Галка выбранного варианта: зелёная, потому что это подтверждение. */
export const CheckIcon: FC<CheckIconProps> = ({ size = VIEW_BOX_SIZE }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS['leaf-deep']}
    strokeLinecap="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    width={size}
  >
    <Path d={CHECK} />
  </Svg>
);
