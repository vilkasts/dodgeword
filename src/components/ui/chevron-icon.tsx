import type { FC } from 'react';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type ChevronIconProps = {
  size?: number;
};

const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2.5;
/** Геометрия — из макета `Mode` канваса. */
const CHEVRON = 'M9 5 L16 12 L9 19';

/** Стрелка списка: вправо — закрыт, повёрнутая вниз — открыт. */
export const ChevronIcon: FC<ChevronIconProps> = ({ size = VIEW_BOX_SIZE }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.cocoa}
    strokeLinecap="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    width={size}
  >
    <Path d={CHEVRON} />
  </Svg>
);
