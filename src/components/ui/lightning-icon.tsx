import type { FC } from 'react';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type LightningIconProps = {
  size?: number;
};

const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2;
const BOLT = 'M13.5 2.5 L5 13.5 H11 L9.5 21.5 L19 9.5 H12.5 Z';

/**
 * Молния — быстрые темпы: «Спринтер» в званиях вечера (правила 1.33).
 * Обводка чернилами, заливка акцентная — это деталь, а не опасность.
 */
export const LightningIcon: FC<LightningIconProps> = ({ size = VIEW_BOX_SIZE }) => (
  <Svg
    fill={SVG_COLORS.peach}
    height={size}
    stroke={SVG_COLORS.ink}
    strokeLinejoin="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    width={size}
  >
    <Path d={BOLT} />
  </Svg>
);
