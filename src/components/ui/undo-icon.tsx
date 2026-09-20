import type { FC } from 'react';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type UndoIconProps = {
  size?: number;
};

const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2;
/** Дуга назад и стрелка на её конце: «вернуть как было». */
const ARC = 'M5 12a7 7 0 1 0 2.2-5.1';
const HEAD = 'M4 4v4h4';

/** Возврат к имени по умолчанию (§4 п.2). */
export const UndoIcon: FC<UndoIconProps> = ({ size = VIEW_BOX_SIZE }) => (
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
    <Path d={ARC} />
    <Path d={HEAD} />
  </Svg>
);
