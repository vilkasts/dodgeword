import type { FC } from 'react';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type ArrowLeftIconProps = {
  size?: number;
};

const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2;
/** Древко и наконечник: стрелка, а не шеврон — направление читается издалека. */
const SHAFT = 'M19 12H6';
const HEAD = 'M11 6l-6 6 6 6';

/** Стрелка «назад» — шаг подготовки назад (§4). */
export const ArrowLeftIcon: FC<ArrowLeftIconProps> = ({ size = VIEW_BOX_SIZE }) => (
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
    <Path d={SHAFT} />
    <Path d={HEAD} />
  </Svg>
);
