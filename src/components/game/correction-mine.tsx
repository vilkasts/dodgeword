import type { FC } from 'react';
import { Pressable, Text } from 'react-native';

type CorrectionMineProps = {
  /** «№2 вода» — номер тот же, что видели объясняющий и судья. */
  label: string;
  accessibilityLabel: string;
  /** Отмечена сработавшей в исправленном итоге. */
  isHit: boolean;
  /** Снята разминированием: сработать не могла (§12), выбрать нельзя. */
  isDisarmed: boolean;
  testID: string;
  onPress: () => void;
};

/** Одна строка полных классов на состояние: собранный из кусков класс Tailwind не увидит. */
const surfaceClass = (isHit: boolean, isDisarmed: boolean): string => {
  if (isDisarmed) return 'border-sand bg-butter';

  return isHit ? 'border-ink bg-blast' : 'border-ink bg-card';
};

const labelClass = (isHit: boolean, isDisarmed: boolean): string => {
  if (isDisarmed) return 'text-sand line-through';

  return isHit ? 'text-tomato-deep' : 'text-ink';
};

/**
 * Мина в окне исправления (правила 1.24). Сработавшая — на подложке
 * опасности: томатный здесь по прямому назначению. Снятая — серая и
 * перечёркнутая, как у судьи, и не нажимается.
 */
export const CorrectionMine: FC<CorrectionMineProps> = ({
  label,
  accessibilityLabel,
  isHit,
  isDisarmed,
  testID,
  onPress,
}) => (
  <Pressable
    accessibilityLabel={accessibilityLabel}
    accessibilityRole="checkbox"
    accessibilityState={{ checked: isHit, disabled: isDisarmed }}
    className={`h-11 justify-center rounded-full border-2 px-4 ${surfaceClass(isHit, isDisarmed)}`}
    disabled={isDisarmed}
    testID={testID}
    onPress={onPress}
  >
    <Text className={`font-body-extrabold text-body-md ${labelClass(isHit, isDisarmed)}`}>
      {label}
    </Text>
  </Pressable>
);
