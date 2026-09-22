import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Circle, Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from '@/components/ui/svg-colors';

type DisarmMineState = 'idle' | 'selected' | 'disabled';

type DisarmMineProps = {
  /** Номер мины — порядок вписанных полей без пустых (§6 экран 1, TRAP-09). */
  number: number;
  /** «Мина №3» — для экранного диктора: цифра без контекста ничего не говорит. */
  accessibilityLabel: string;
  isSelected: boolean;
  /** Очков не хватает — мина видна, но не выбирается (EXPL-06). */
  isDisabled: boolean;
  testID: string;
  onPress: () => void;
};

// Все размеры — в системе координат холста 56×56: плитка ровно такой ширины,
// и рожки не вылезают за её коробку, поэтому зазоры в ряду честные.
const SIZE = 56;
const CENTER = SIZE / 2;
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

// Рожки считаются один раз: их форма не зависит ни от номера, ни от выбора.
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

// Выбор красится медовым — тот же цвет выбранного пункта, что у списков
// (DESIGN.md). Только цвета: классы трансформаций у живого узла не меняем.
const fillByState: Record<DisarmMineState, string> = {
  idle: SVG_COLORS.blast,
  selected: SVG_COLORS.honey,
  disabled: SVG_COLORS.butter,
};
const strokeByState: Record<DisarmMineState, string> = {
  idle: SVG_COLORS.ink,
  selected: SVG_COLORS.ink,
  disabled: SVG_COLORS.sand,
};
const numberColorByState: Record<DisarmMineState, string> = {
  idle: 'text-ink',
  selected: 'text-ink',
  disabled: 'text-sand',
};

/**
 * Мина на выбор для разминирования (§6 экран 2, EXPL-05, правила 1.18).
 *
 * Все мины одного размера и без слов: объясняющий выбирает по номеру, и
 * плитка не должна выдавать длину слова, как её выдаёт плашка у судьи.
 */
export const DisarmMine: FC<DisarmMineProps> = ({
  number,
  accessibilityLabel,
  isSelected,
  isDisabled,
  testID,
  onPress,
}) => {
  const state: DisarmMineState = isDisabled ? 'disabled' : isSelected ? 'selected' : 'idle';

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected, disabled: isDisabled }}
      className="h-14 w-14 items-center justify-center"
      disabled={isDisabled}
      testID={testID}
      onPress={onPress}
    >
      <View className="absolute inset-0">
        <Svg height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE}>
          {HORN_PATHS.map((path) => (
            <Path
              d={path}
              fill={fillByState[state]}
              key={path}
              stroke={strokeByState[state]}
              strokeLinejoin="round"
              strokeWidth={HORN_STROKE}
            />
          ))}
          <Circle
            cx={CENTER}
            cy={CENTER}
            fill={fillByState[state]}
            r={BODY_RADIUS}
            stroke={strokeByState[state]}
            strokeWidth={BODY_STROKE}
          />
        </Svg>
      </View>
      {/* Номер — главное на плитке: по нему, а не по счёту слева направо,
          объясняющий понимает, какую мину снимает. */}
      <Text className={`font-display text-body-xl ${numberColorByState[state]}`}>{number}</Text>
    </Pressable>
  );
};
