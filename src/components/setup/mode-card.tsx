import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { CheckIcon } from '@/components/ui/check-icon';
import { Chip } from '@/components/ui/chip';

type ModeCardProps = {
  title: string;
  /** Чем режим отличается: одна-две строки человеческим языком (§3.1). */
  note: string;
  /** Ярлык-настроение; у выбранной карточки его место занимает галка. */
  chipLabel: string;
  chipVariant: 'success' | 'accent' | 'default';
  isSelected: boolean;
  /** Сторона крена выбранной карточки: нечётные валятся влево, чётные вправо. */
  tilt: 'left' | 'right';
  onPress: () => void;
  testID: string;
};

const CHECK_SIZE = 24;

/** Карточка режима игры (§3.1, SETUP-03): выбранная выделена и накренена. */
export const ModeCard: FC<ModeCardProps> = ({
  title,
  note,
  chipLabel,
  chipVariant,
  isSelected,
  tilt,
  onPress,
  testID,
}) => (
  <Pressable
    accessibilityRole="radio"
    accessibilityState={{ selected: isSelected }}
    onPress={onPress}
  >
    {/*
      Ключ меняется вместе с выбором, и карточка пересоздаётся вместо правки
      className. NativeWind разбирает трансформации в рантайме, и **смена**
      такого класса у живого элемента ловит гонку с навигационным контекстом
      (nativewind#1536): приложение падает «Couldn't find a navigation context».
    */}
    <Card
      key={isSelected ? 'selected' : 'idle'}
      testID={testID}
      tilt={isSelected ? tilt : 'none'}
      variant={isSelected ? 'highlighted' : 'default'}
    >
      <View className="gap-1">
        {/* Высота шапки постоянна: чип выше галки, и без неё заголовок
            с описанием подпрыгивали бы при выборе режима. */}
        <View className="min-h-9 flex-row items-center justify-between">
          <Text className="font-display text-body-lg text-ink">{title}</Text>
          {isSelected ? (
            <CheckIcon size={CHECK_SIZE} />
          ) : (
            <Chip label={chipLabel} testID={`${testID}-chip`} variant={chipVariant} />
          )}
        </View>
        <Text className="font-body text-body-md text-cocoa">{note}</Text>
      </View>
    </Card>
  </Pressable>
);
