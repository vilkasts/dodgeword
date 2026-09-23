import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';

import { MineIcon } from '@/components/ui/mine-icon';
import { SVG_COLORS } from '@/components/ui/svg-colors';

type DisarmMineState = 'idle' | 'selected' | 'disabled';

type DisarmMineProps = {
  /** Номер мины — порядок вписанных полей без пустых (§6 экран 1, MINE-09). */
  number: number;
  /** «Мина №3» — для экранного диктора: цифра без контекста ничего не говорит. */
  accessibilityLabel: string;
  isSelected: boolean;
  /** Очков не хватает — мина видна, но не выбирается (EXPL-06). */
  isDisabled: boolean;
  testID: string;
  onPress: () => void;
};

const SIZE = 56;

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
        <MineIcon fill={fillByState[state]} size={SIZE} stroke={strokeByState[state]} />
      </View>
      {/* Номер — главное на плитке: по нему, а не по счёту слева направо,
          объясняющий понимает, какую мину снимает. */}
      <Text className={`font-display text-body-xl ${numberColorByState[state]}`}>{number}</Text>
    </Pressable>
  );
};
