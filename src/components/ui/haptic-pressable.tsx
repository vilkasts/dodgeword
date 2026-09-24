import type { FC } from 'react';
import { Pressable } from 'react-native';
import type { GestureResponderEvent, PressableProps } from 'react-native';

import { useHaptics } from '@/hooks/use-haptics';

type HapticPressableProps = PressableProps & {
  /**
   * false — у нажатия свой, более выразительный отклик («Мимо», подрыв,
   * «Крутануть ещё раз»): два толчка подряд смазали бы его.
   */
  hasHaptic?: boolean;
};

/**
 * Нажимаемое с еле заметным толчком: действие чувствуется пальцем, даже когда
 * глаза смотрят в комнату, а не в экран. Толчок — только при настоящем
 * нажатии: неактивная кнопка `onPress` не зовёт, и молчит.
 *
 * Толчок — у **действий**, а не у выбора (решено с пользователем 2026-09-24):
 * `Button` (главная кнопка экрана, кнопки окон, завершение партии),
 * `IconButton` (назад, крестик, звук) и монета. Списки, степпер, «+»/«−»,
 * поля ввода, «вернуть имя», карточки режима, темпа и настроек — обычный
 * `Pressable`: там перебирают варианты, и дрожь на каждом касании мешает.
 */
export const HapticPressable: FC<HapticPressableProps> = ({
  onPress,
  hasHaptic = true,
  ...rest
}) => {
  const { press } = useHaptics();

  const handlePress = (event: GestureResponderEvent): void => {
    if (hasHaptic) press();
    onPress?.(event);
  };

  return <Pressable {...rest} onPress={onPress == null ? undefined : handlePress} />;
};
