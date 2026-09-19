import type { FC } from 'react';
import { Circle, Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type SwordIconProps = {
  size?: number;
};

/**
 * Меч для экрана «Соперники». Собственный рисунок (DESIGN.md: только свои
 * иллюстрации), язык — обводка `ink` со скруглёнными концами, как у бомбы.
 *
 * Важное про геометрию: **центр viewBox приходится на середину клинка**, а не
 * на середину меча. Повороты в React Native идут вокруг центра вида, и только
 * так два меча скрещиваются лезвиями, а не рукоятями. Отсюда несимметричный
 * viewBox: сверху добавлено пустое поле.
 */
const VIEW_BOX = { x: 0, y: -20, width: 28, height: 88 };
const STROKE_WIDTH = 2;

// Клинок слегка сужается к острию по дуге — прямые грани выглядят линейкой.
const BLADE = 'M14 2 C16.6 10 17.5 20 17.5 40 L17.5 44 L10.5 44 L10.5 40 C10.5 20 11.4 10 14 2 Z';
// Дол: без него клинок читается плоским.
const FULLER = 'M14 11 L14 39';
// Пятка клинка — короткий переход к гарде.
const RICASSO = 'M11.9 44 L16.1 44 L16.1 47 L11.9 47 Z';
// Крестовина с загнутыми вверх концами — гербовая форма, а не палка.
const GUARD = 'M3.5 46 Q9 51.5 14 48.2 Q19 51.5 24.5 46';
const GRIP = 'M11.4 49 L16.6 49 L16.6 61 L11.4 61 Z';
// Обмотка рукояти: три косые перевязки.
const WRAPS = ['M11.4 52.4 L16.6 51.4', 'M11.4 55.8 L16.6 54.8', 'M11.4 59.2 L16.6 58.2'];
const POMMEL = { cx: '14', cy: '64.2', r: '3.6' };
const POMMEL_EYE = { cx: '14', cy: '64.2', r: '1.2' };

export const SwordIcon: FC<SwordIconProps> = ({ size = VIEW_BOX.height }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.ink}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`${VIEW_BOX.x} ${VIEW_BOX.y} ${VIEW_BOX.width} ${VIEW_BOX.height}`}
    width={(size * VIEW_BOX.width) / VIEW_BOX.height}
  >
    {/* Заливки не декор: на перекрестье видно, какой меч сверху. */}
    <Path d={BLADE} fill={SVG_COLORS.card} />
    <Path d={FULLER} />
    <Path d={RICASSO} fill={SVG_COLORS.card} />
    <Path d={GUARD} />
    <Path d={GRIP} fill={SVG_COLORS.peach} />
    {WRAPS.map((wrap) => (
      <Path d={wrap} key={wrap} />
    ))}
    <Circle cx={POMMEL.cx} cy={POMMEL.cy} fill={SVG_COLORS.peach} r={POMMEL.r} />
    <Circle cx={POMMEL_EYE.cx} cy={POMMEL_EYE.cy} fill={SVG_COLORS.ink} r={POMMEL_EYE.r} />
  </Svg>
);
