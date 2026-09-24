import type { FC } from 'react';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type ReloadIconProps = {
  size?: number;
};

const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2;
/**
 * Дуга по часовой и стрелка на её конце — зеркало `UndoIcon`: там «вернуть
 * как было», здесь «ещё раз».
 */
const ARC = 'M19 12a7 7 0 1 1-2.2-5.1';
const HEAD = 'M20 4v4h-4';

/** «Крутануть ещё раз» на барабанах названия (§4 п.1). */
export const ReloadIcon: FC<ReloadIconProps> = ({ size = VIEW_BOX_SIZE }) => (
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
