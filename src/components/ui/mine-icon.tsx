import type { FC } from 'react';
import { Circle, Path, Svg } from 'react-native-svg';

// Все размеры — в системе координат холста 56×56: рожки не вылезают за его
// коробку, поэтому рисунок любого размера стоит в раскладке честно.
const VIEW_BOX = 56;
const CENTER = VIEW_BOX / 2;
const BODY_RADIUS = 17;
const BODY_STROKE = 2.5;
const HORN_STROKE = 2;
/** Основание рожка уходит под корпус: там его линию прячет заливка. */
const HORN_FROM = 14;
const HORN_TO = 25;
const HORN_BASE_HALF = 2.4;
const HORN_TIP_HALF = 3.4;
const HORN_COUNT = 8;
const FULL_TURN_DEG = 360;
const DEG_TO_RAD = Math.PI / 180;

/** Точка на луче `angle` на расстоянии `radius`, сдвинутая поперёк луча на `side`. */
const pointAt = (angle: number, radius: number, side: number): string => {
  const x = CENTER + Math.cos(angle) * radius - Math.sin(angle) * side;
  const y = CENTER + Math.sin(angle) * radius + Math.cos(angle) * side;

  return `${x.toFixed(2)} ${y.toFixed(2)}`;
};

// Рожки считаются один раз: их форма не зависит ни от размера, ни от цвета.
// Тупой столбик, чуть шире к торцу, — тот же рожок, что у плашек мин (mine-plate).
const HORN_PATHS = Array.from({ length: HORN_COUNT }, (_, index) => {
  const angle = ((FULL_TURN_DEG / HORN_COUNT) * index - FULL_TURN_DEG / 4) * DEG_TO_RAD;

  return [
    `M${pointAt(angle, HORN_FROM, -HORN_BASE_HALF)}`,
    `L${pointAt(angle, HORN_TO, -HORN_TIP_HALF)}`,
    `L${pointAt(angle, HORN_TO, HORN_TIP_HALF)}`,
    `L${pointAt(angle, HORN_FROM, HORN_BASE_HALF)}`,
    'Z',
  ].join(' ');
});

type MineIconProps = {
  size: number;
  /** Цвета приходят из `SVG_COLORS`: смысл (выбрана, недоступна) решает вызывающий. */
  fill: string;
  stroke: string;
};

/**
 * Круглая мина с восемью рожками — одна на всё приложение: плитка
 * разминирования (правила 1.18) и карточка «Ещё мина» в магазине (правила 1.20).
 */
export const MineIcon: FC<MineIconProps> = ({ size, fill, stroke }) => (
  <Svg height={size} viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`} width={size}>
    {HORN_PATHS.map((path) => (
      <Path
        d={path}
        fill={fill}
        key={path}
        stroke={stroke}
        strokeLinejoin="round"
        strokeWidth={HORN_STROKE}
      />
    ))}
    <Circle
      cx={CENTER}
      cy={CENTER}
      fill={fill}
      r={BODY_RADIUS}
      stroke={stroke}
      strokeWidth={BODY_STROKE}
    />
  </Svg>
);
