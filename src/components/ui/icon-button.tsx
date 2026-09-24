import type { FC, ReactNode } from 'react';
import { View } from 'react-native';
import { HapticPressable } from '@/components/ui/haptic-pressable';

type IconButtonProps = {
  /** Только для голосового доступа: на кнопке один значок без подписи. */
  accessibilityLabel: string;
  /** `true` подсвечивает кнопку медовым — она сейчас что-то делает. */
  isActive?: boolean;
  testID: string;
  icon: ReactNode;
  onPress: () => void;
};

/**
 * Квадратная наклейка 44×44 со значком — минимальная зона касания из DESIGN.md
 * «Сквозные правила экранов». Геометрия одна на всё приложение: стрелку
 * «назад», крестик выхода и динамик различает только значок внутри.
 *
 * Подсветка меняет **цвет** фона, а не класс-трансформацию: смена
 * `rotate-*`/`translate-*` у смонтированного узла роняет NativeWind
 * (CLAUDE.md, nativewind#1536), а цвет переключать безопасно.
 */
export const IconButton: FC<IconButtonProps> = ({
  accessibilityLabel,
  isActive = false,
  testID,
  icon,
  onPress,
}) => (
  <View className="relative h-11 w-11">
    <View className="pointer-events-none absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-btn-sm bg-ink" />
    <HapticPressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className={`h-11 w-11 items-center justify-center rounded-btn-sm border-2 border-ink ${
        isActive ? 'bg-honey' : 'bg-card'
      }`}
      testID={testID}
      onPress={onPress}
    >
      {icon}
    </HapticPressable>
  </View>
);
