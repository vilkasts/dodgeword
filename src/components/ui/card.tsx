import type { FC, ReactNode } from 'react';
import { View } from 'react-native';

type CardVariant = 'default' | 'highlighted';
type CardTilt = 'none' | 'left' | 'right';

type CardProps = {
  children: ReactNode;
  testID: string;
  variant?: CardVariant;
  tilt?: CardTilt;
};

// Тень — отдельный слой под карточкой, а не box-shadow: NativeWind выбрасывает
// из него смещение (подробности — в tailwind.config.js).
const shadowOffsetByVariant: Record<CardVariant, string> = {
  default: 'translate-x-0.75 translate-y-0.75',
  highlighted: 'translate-x-1 translate-y-1',
};

const surfaceByVariant: Record<CardVariant, string> = {
  default: 'border-2 bg-card',
  highlighted: 'border-3 bg-cream',
};

const rotationByTilt: Record<CardTilt, string> = {
  none: '',
  left: '-rotate-1',
  right: 'rotate-1',
};

export const Card: FC<CardProps> = ({ children, testID, variant = 'default', tilt = 'none' }) => (
  <View testID={testID} className={`relative ${rotationByTilt[tilt]}`}>
    <View
      className={`pointer-events-none absolute inset-0 rounded-card-lg bg-ink ${shadowOffsetByVariant[variant]}`}
    />
    <View className={`rounded-card-lg border-ink px-5 py-4 ${surfaceByVariant[variant]}`}>
      {children}
    </View>
  </View>
);
