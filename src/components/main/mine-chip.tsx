import type { FC } from 'react';
import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Text, View } from 'react-native';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from '@/components/ui/svg-colors';

type MineChipProps = {
  label: string;
  /** Класс наклона: плашки на сцене стоят вразнобой. Постоянный на всю жизнь
   * элемента — менять класс трансформации у смонтированного нельзя. */
  tilt: string;
  left: number;
  top: number;
};

type ChipSize = { width: number; height: number };

// Рожок якорной мины — короткий столбик, чуть расширяющийся к торцу, обведённый
// той же линией, что и корпус, и залитый тем же цветом. Не треугольник: у мины
// рожки тупые, острыми их рисуют только в мультфильмах.
const HORN_LENGTH = 8;
const HORN_BASE_HALF = 2.4;
const HORN_TIP_HALF = 3.2;
/** Насколько основание уходит внутрь корпуса: там линия прячется под заливкой. */
const HORN_INSET = 4;
const HORN_STROKE = 2;
/** Желаемый шаг между рожками на прямой стороне; по нему считается их число. */
const HORN_SPACING = 26;
const HORNS_MIN_PER_EDGE = 1;
/**
 * Углы рожков на закруглении, от направления «вправо» по часовой стрелке.
 * Закругления — половина контура плашки, и без них рожки толпились бы на
 * прямых сторонах, оставляя торцы лысыми.
 */
const CAP_HORN_ANGLES = [-55, 0, 55];
/** Поля холста: длина рожка плюс его обводка, иначе торец подрежется краем. */
const CANVAS_PAD = HORN_LENGTH + HORN_STROKE;

/** Точка в координатах Svg: холст больше плашки на поле с каждой стороны. */
const point = (x: number, y: number): string =>
  `${(x + CANVAS_PAD).toFixed(1)} ${(y + CANVAS_PAD).toFixed(1)}`;

/** Столбик от точки на контуре плашки наружу по нормали. */
const horn = (x: number, y: number, normalX: number, normalY: number): string => {
  // Касательная — нормаль, повёрнутая на 90 градусов.
  const tangentX = -normalY;
  const tangentY = normalX;
  const baseX = x - normalX * HORN_INSET;
  const baseY = y - normalY * HORN_INSET;
  const tipX = x + normalX * HORN_LENGTH;
  const tipY = y + normalY * HORN_LENGTH;

  return [
    `M ${point(baseX + tangentX * HORN_BASE_HALF, baseY + tangentY * HORN_BASE_HALF)}`,
    `L ${point(tipX + tangentX * HORN_TIP_HALF, tipY + tangentY * HORN_TIP_HALF)}`,
    `L ${point(tipX - tangentX * HORN_TIP_HALF, tipY - tangentY * HORN_TIP_HALF)}`,
    `L ${point(baseX - tangentX * HORN_BASE_HALF, baseY - tangentY * HORN_BASE_HALF)}`,
    'Z',
  ].join(' ');
};

const hornPaths = ({ width, height }: ChipSize): string[] => {
  const radius = height / 2;
  // Прямой участок между закруглениями: на него и садятся верхние рожки.
  const span = width - height;
  const perEdge = Math.max(HORNS_MIN_PER_EDGE, Math.round(span / HORN_SPACING));
  const paths: string[] = [];

  for (let i = 1; i <= perEdge; i += 1) {
    const x = radius + (span * i) / (perEdge + 1);

    paths.push(horn(x, 0, 0, -1));
    paths.push(horn(x, height, 0, 1));
  }

  for (const angle of CAP_HORN_ANGLES) {
    const radians = (angle * Math.PI) / 180;
    const normalX = Math.cos(radians);
    const normalY = Math.sin(radians);

    // Правое закругление, затем его зеркало — левое.
    paths.push(
      horn(width - radius + normalX * radius, radius + normalY * radius, normalX, normalY),
    );
    paths.push(horn(radius - normalX * radius, radius + normalY * radius, -normalX, normalY));
  }

  return paths;
};

/**
 * Слово-ловушка в демке — морская мина: та же плашка, но с рожками по контуру.
 *
 * Размер плашки задаёт текст, а он в каждом языке свой, поэтому рожки нельзя
 * нарисовать заранее: сцена сперва меряет плашку через `onLayout`, и только
 * потом под неё кладётся холст. Холст идёт в разметке **до** плашки — так он
 * оказывается под ней, и основания рожков прячутся под непрозрачной заливкой.
 */
export const MineChip: FC<MineChipProps> = ({ label, tilt, left, top }) => {
  const [size, setSize] = useState<ChipSize | null>(null);

  const handleLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;

    if (size !== null && size.width === width && size.height === height) return;

    setSize({ width, height });
  };

  return (
    <View className={`absolute ${tilt}`} style={{ left, top }}>
      {size !== null && (
        <View className="absolute" style={{ left: -CANVAS_PAD, top: -CANVAS_PAD }}>
          <Svg height={size.height + CANVAS_PAD * 2} width={size.width + CANVAS_PAD * 2}>
            {hornPaths(size).map((path) => (
              <Path
                d={path}
                fill={SVG_COLORS.blast}
                key={path}
                stroke={SVG_COLORS.ink}
                strokeLinejoin="round"
                strokeWidth={HORN_STROKE}
              />
            ))}
          </Svg>
        </View>
      )}

      <View
        className="rounded-full border-2 border-ink bg-blast px-3 py-1.5"
        onLayout={handleLayout}
      >
        <Text className="font-display text-body-md text-tomato-deep">{label}</Text>
      </View>
    </View>
  );
};
