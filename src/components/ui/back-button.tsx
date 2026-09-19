import type { FC } from 'react';
import { Pressable, View } from 'react-native';

import { ArrowLeftIcon } from './arrow-left-icon';

type BackButtonProps = {
  /** Только для голосового доступа: на кнопке одна стрелка без подписи. */
  accessibilityLabel: string;
  onPress: () => void;
  testID: string;
};

const ICON_SIZE = 22;

/**
 * Квадратная наклейка-стрелка 44×44 — минимальная зона касания из DESIGN.md
 * «Сквозные правила экранов». Общая для всех экранов подготовки: возврат
 * нужен на каждом шаге, а сама кнопка ничего не знает о шагах.
 */
export const BackButton: FC<BackButtonProps> = ({ accessibilityLabel, onPress, testID }) => (
  <View className="relative h-11 w-11">
    <View className="pointer-events-none absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-btn-sm bg-ink" />
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className="h-11 w-11 items-center justify-center rounded-btn-sm border-2 border-ink bg-card"
      testID={testID}
      onPress={onPress}
    >
      <ArrowLeftIcon size={ICON_SIZE} />
    </Pressable>
  </View>
);
