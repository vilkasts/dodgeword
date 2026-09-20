import type { FC } from 'react';
import { Circle, Line, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type GearIconProps = {
  size?: number;
};

const VIEW_BOX_SIZE = 24;
const STROKE_WIDTH = 2;
const CENTER = VIEW_BOX_SIZE / 2;
const RIM_RADIUS = 5.6;
const CORE_RADIUS = 2.2;
const TOOTH_INNER_RADIUS = 6.4;
const TOOTH_OUTER_RADIUS = 9.2;
const TOOTH_COUNT = 8;

/**
 * Зубцы считаются, а не выписываются строкой пути: восемь координат, набранных
 * руками, собирают опечатки, которые видно только на устройстве
 * (та же причина, по которой `animal-shapes.ts` генерируется).
 */
const TEETH = Array.from({ length: TOOTH_COUNT }, (_, index) => {
  const angle = (index * 2 * Math.PI) / TOOTH_COUNT;

  return {
    x1: CENTER + TOOTH_INNER_RADIUS * Math.cos(angle),
    y1: CENTER + TOOTH_INNER_RADIUS * Math.sin(angle),
    x2: CENTER + TOOTH_OUTER_RADIUS * Math.cos(angle),
    y2: CENTER + TOOTH_OUTER_RADIUS * Math.sin(angle),
  };
});

/** Шестерёнка настроек: та же плоская обводка `ink`, что у остальных иконок. */
export const GearIcon: FC<GearIconProps> = ({ size = VIEW_BOX_SIZE }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.ink}
    strokeLinecap="round"
    strokeWidth={STROKE_WIDTH}
    viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    width={size}
  >
    {TEETH.map((tooth, index) => (
      <Line key={index} x1={tooth.x1} x2={tooth.x2} y1={tooth.y1} y2={tooth.y2} />
    ))}
    <Circle cx={CENTER} cy={CENTER} r={RIM_RADIUS} />
    <Circle cx={CENTER} cy={CENTER} r={CORE_RADIUS} />
  </Svg>
);
