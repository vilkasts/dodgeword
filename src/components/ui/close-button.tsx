import type { FC } from 'react';
import { Pressable, View } from 'react-native';

import { CloseIcon } from './close-icon';

type CloseButtonProps = {
  /** Только для голосового доступа: на кнопке один крестик без подписи. */
  accessibilityLabel: string;
  onPress: () => void;
  testID: string;
};

const ICON_SIZE = 22;

/**
 * Крестик-наклейка 44×44 — та же геометрия, что у стрелки «назад»
 * (`back-button.tsx`), и та же графика, что у крестика модалки.
 *
 * Стрелка и крестик не взаимозаменяемы: стрелка обещает предыдущий шаг,
 * крестик — выход. В ходу предыдущего шага нет, поэтому там крестик.
 */
export const CloseButton: FC<CloseButtonProps> = ({ accessibilityLabel, onPress, testID }) => (
  <View className="relative h-11 w-11">
    <View className="pointer-events-none absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-btn-sm bg-ink" />
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className="h-11 w-11 items-center justify-center rounded-btn-sm border-2 border-ink bg-card"
      testID={testID}
      onPress={onPress}
    >
      <CloseIcon size={ICON_SIZE} />
    </Pressable>
  </View>
);
