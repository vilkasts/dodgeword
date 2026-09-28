import type { FC } from 'react';
import { Text, View } from 'react-native';

import { HapticPressable } from '@/components/ui/haptic-pressable';

type DisarmPillProps = {
  /** Действие или причина: «Снять мину №2 · 1 очко», «Снять за 1 очко», «Не хватает очков». */
  label: string;
  isDisabled: boolean;
  onPress: () => void;
};

/**
 * Кнопка разминирования (правила 1.39): компактная пилюля под карточкой, а не
 * кнопка во всю ширину — на экране главное слово, а не покупка.
 *
 * Два вида — два разных элемента, а не смена классов на одном: у живой
 * наклейки есть слой-тень со сдвигом, а класс трансформации на смонтированном
 * узле менять нельзя (CLAUDE.md). Пунктир — «нажимать пока нечего», наклейка —
 * действие, с тем же лёгким толчком, что у `Button`.
 */
export const DisarmPill: FC<DisarmPillProps> = ({ label, isDisabled, onPress }) =>
  isDisabled ? (
    <View
      accessibilityRole="button"
      accessibilityState={{ disabled: true }}
      className="h-11 items-center justify-center self-center rounded-full border-2 border-dashed border-sand px-5"
      testID="explainer.btn-disarm"
    >
      <Text className="font-body-extrabold text-body-md text-cocoa">{label}</Text>
    </View>
  ) : (
    <View className="relative self-center">
      <View className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-full bg-ink" />
      <HapticPressable
        accessibilityRole="button"
        className="h-11 items-center justify-center rounded-full border-2 border-ink bg-card px-5"
        testID="explainer.btn-disarm"
        onPress={onPress}
      >
        <Text className="font-body-extrabold text-body-md text-ink">{label}</Text>
      </HapticPressable>
    </View>
  );
