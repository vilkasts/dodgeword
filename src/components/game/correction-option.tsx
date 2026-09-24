import type { FC } from 'react';
import { Pressable, Text } from 'react-native';

import { CheckIcon } from '@/components/ui/check-icon';

type CorrectionOptionProps = {
  label: string;
  isSelected: boolean;
  testID: string;
  onPress: () => void;
};

const CHECK_SIZE = 20;

/**
 * Вариант исхода в окне исправления (правила 1.24). Выбранный — на `honey`
 * с галкой, как пункт выпадающего списка (DESIGN.md): меняется только цвет,
 * крен у живого узла не переключаем.
 */
export const CorrectionOption: FC<CorrectionOptionProps> = ({
  label,
  isSelected,
  testID,
  onPress,
}) => (
  <Pressable
    accessibilityRole="radio"
    accessibilityState={{ selected: isSelected }}
    className={`min-h-12 flex-row items-center justify-between rounded-2xl border-2 border-ink px-4 py-2.5 ${
      isSelected ? 'bg-honey' : 'bg-card'
    }`}
    testID={testID}
    onPress={onPress}
  >
    <Text className="font-body-extrabold text-body-md text-ink">{label}</Text>
    {isSelected && <CheckIcon size={CHECK_SIZE} />}
  </Pressable>
);
