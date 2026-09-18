import type { FC } from 'react';
import { Text, View } from 'react-native';

type ChipVariant = 'default' | 'accent' | 'success' | 'dark';

type ChipProps = {
  label: string;
  testID: string;
  variant?: ChipVariant;
};

// Тёмный чип («куплено», статус) — единственный без обводки, как на борде Style.
const surfaceByVariant: Record<ChipVariant, string> = {
  default: 'border-1.5 border-ink bg-card',
  accent: 'border-1.5 border-ink bg-peach',
  success: 'border-1.5 border-ink bg-leaf-bg',
  dark: 'bg-ink',
};

const labelByVariant: Record<ChipVariant, string> = {
  default: 'font-body-bold text-ink',
  accent: 'font-body-extrabold text-ink',
  success: 'font-body-extrabold text-leaf-deep',
  dark: 'font-body-extrabold text-butter',
};

export const Chip: FC<ChipProps> = ({ label, testID, variant = 'default' }) => (
  <View testID={testID} className={`rounded-full px-3.25 py-2 ${surfaceByVariant[variant]}`}>
    <Text className={`text-body-sm ${labelByVariant[variant]}`}>{label}</Text>
  </View>
);
