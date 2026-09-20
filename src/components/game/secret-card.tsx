import type { FC, ReactNode } from 'react';
import { View } from 'react-native';

type SecretCardProps = {
  children: ReactNode;
  testID?: string;
};

/**
 * Карточка секрета — одна и та же под шторкой и после раскрытия (§6).
 *
 * Общая оболочка нужна ради обещания «слово появится прямо здесь»: при
 * одинаковом наклоне, обводке и высоте раскрытие читается как наводка на
 * резкость, а не как смена экрана.
 */
export const SecretCard: FC<SecretCardProps> = ({ children, testID }) => (
  <View className="relative -rotate-1" testID={testID}>
    {/* Тень — отдельным слоем, как в card.tsx: box-shadow NativeWind не переживает. */}
    <View className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-card-lg bg-ink" />
    <View className="min-h-28 items-center justify-center rounded-card-lg border-2 border-ink bg-card px-6 py-6">
      {children}
    </View>
  </View>
);
