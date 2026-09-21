import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { CheckIcon } from '@/components/ui/check-icon';

type TempoCardProps = {
  /** «Прогулка», «Быстрый», «Молния» — имя темпа из локали (§6 экран 2). */
  title: string;
  /** «60 с» — сколько идёт ход на этом темпе. */
  durationLabel: string;
  /**
   * «×2» — множитель цены слова; null у обычного темпа: ×1 ничего не меняет,
   * и подпись сообщала бы пустое.
   */
  multiplierLabel: string | null;
  isSelected: boolean;
  /** Сторона крена выбранной карточки: нечётные валятся влево, чётные вправо. */
  tilt: 'left' | 'right';
  testID: string;
  onPress: () => void;
};

const CHECK_SIZE = 18;

/**
 * Карточка темпа (§6 экран 2, EXPL-03). Втроём стоят в ряд, выбранная
 * накренена и выделена — то же правило выбора, что у карточек режима игры.
 *
 * Ключ меняется вместе с выбором, и карточка пересоздаётся вместо правки
 * className: NativeWind разбирает трансформации в рантайме, и **смена** такого
 * класса у живого элемента ловит гонку с навигационным контекстом
 * (nativewind#1536).
 */
export const TempoCard: FC<TempoCardProps> = ({
  title,
  durationLabel,
  multiplierLabel,
  isSelected,
  tilt,
  testID,
  onPress,
}) => (
  <Pressable
    accessibilityRole="radio"
    accessibilityState={{ selected: isSelected }}
    className="flex-1"
    onPress={onPress}
  >
    <Card
      key={isSelected ? 'selected' : 'idle'}
      testID={testID}
      tilt={isSelected ? tilt : 'none'}
      variant={isSelected ? 'highlighted' : 'default'}
    >
      <View className="items-center gap-0.5">
        {/* Высота строки с галкой постоянна: без неё ряд подпрыгивал бы при
            каждом выборе — карточки стоят плечом к плечу. */}
        <View className="h-5 justify-center">{isSelected && <CheckIcon size={CHECK_SIZE} />}</View>
        <Text className="text-center font-body-extrabold text-body-md text-ink">{title}</Text>
        <Text className="font-body text-body-sm text-cocoa">{durationLabel}</Text>
        {multiplierLabel !== null && (
          <Text className="font-display text-body-lg text-tomato-deep">{multiplierLabel}</Text>
        )}
      </View>
    </Card>
  </Pressable>
);
