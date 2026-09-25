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
   * и подпись сообщала бы пустое. Место под строку остаётся и тогда.
   */
  multiplierLabel: string | null;
  isSelected: boolean;
  /** Сторона крена выбранной карточки: нечётные валятся влево, чётные вправо. */
  tilt: 'left' | 'right';
  /**
   * Выбор заперт («Темп вслепую», §10 п.6): карточка не нажимается, подписи
   * песочные. Причина — в строке над рядом, не на каждой карточке.
   */
  isDisabled?: boolean;
  testID: string;
  onPress: () => void;
};

// Кружок 24 с обводкой 2 оставляет 20 внутри — галке нужен воздух по краям.
const CHECK_SIZE = 14;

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
  isDisabled = false,
  testID,
  onPress,
}) => (
  <Pressable
    accessibilityRole="radio"
    accessibilityState={{ selected: isSelected, disabled: isDisabled }}
    className="flex-1"
    disabled={isDisabled}
    onPress={onPress}
  >
    <Card
      key={isSelected ? 'selected' : 'idle'}
      testID={testID}
      tilt={isSelected ? tilt : 'none'}
      variant={isSelected ? 'highlighted' : 'default'}
    >
      <View className="items-center gap-0.5">
        <Text
          className={`text-center font-body-extrabold text-body-md ${isDisabled && !isSelected ? 'text-sand' : 'text-ink'}`}
        >
          {title}
        </Text>
        {/* Длительность и множитель — одной строкой фиксированной высоты: у
            «Прогулки» множителя нет, но строка та же, и карточки остаются
            ровными. 24 px перекрывают body-lg (22 px) с запасом на дисплейный
            шрифт. Отдельные строки делали ряд вдвое выше, чем он того стоит. */}
        <View className="h-6 flex-row items-center gap-1.5">
          <Text
            className={`font-body text-body-sm ${isDisabled && !isSelected ? 'text-sand' : 'text-cocoa'}`}
          >
            {durationLabel}
          </Text>
          {multiplierLabel !== null && (
            <Text
              className={`font-display text-body-lg ${isDisabled && !isSelected ? 'text-sand' : 'text-tomato-deep'}`}
            >
              {multiplierLabel}
            </Text>
          )}
        </View>
      </View>
    </Card>

    {/* Галка — белый кружок на углу, а не своя строка внутри: строка под неё
        стояла пустой у двух карточек из трёх. Висит поверх и в раскладке не
        участвует, появляется вместе с выбором (монтирование, а не смена класса). */}
    {isSelected && (
      <View className="pointer-events-none absolute -right-1.5 -top-2 h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-card">
        <CheckIcon size={CHECK_SIZE} />
      </View>
    )}
  </Pressable>
);
