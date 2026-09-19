import type { FC } from 'react';
import { Circle, Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type SwordIconProps = {
  size?: number;
};

// Собственный рисунок (DESIGN.md: только свои иллюстрации), язык — обводка
// без заливки, скруглённые концы, как у бомбы и кубика.
const VIEW_BOX_WIDTH = 28;
const VIEW_BOX_HEIGHT = 72;
const STROKE_WIDTH = 2.5;

// Клинок — сужающийся к острию, а не линия: линия читается как палка.
const BLADE = 'M14 4 L18 15 L18 44 L10 44 L10 15 Z';
// Дол по центру: без него клинок выглядит плоским.
const FULLER = 'M14 11 L14 41';
// Крестовина слегка выгнута вверх — прямая палка выглядит деталью конструктора.
const GUARD = 'M3 48 Q14 43 25 48';
const GRIP = 'M14 48 L14 60';
const POMMEL = { cx: '14', cy: '64', r: '3.4' };

/** Меч для экрана «Соперники» (§4: команды выбрали названия и сходятся). */
export const SwordIcon: FC<SwordIconProps> = ({ size = VIEW_BOX_HEIGHT }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.ink}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${VIEW_BOX_WIDTH} ${VIEW_BOX_HEIGHT}`}
    width={(size * VIEW_BOX_WIDTH) / VIEW_BOX_HEIGHT}
  >
    <Path d={BLADE} fill={SVG_COLORS.card} />
    <Path d={FULLER} />
    <Path d={GUARD} />
    <Path d={GRIP} />
    <Circle cx={POMMEL.cx} cy={POMMEL.cy} fill={SVG_COLORS.card} r={POMMEL.r} />
  </Svg>
);
