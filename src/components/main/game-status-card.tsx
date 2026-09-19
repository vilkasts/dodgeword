import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';

type GameStatusTone = 'alert' | 'calm';

type GameStatusCardProps = {
  /** Готовая строка-ярлык: «ПАРТИЯ НЕ ДОИГРАНА!» или «ПОСЛЕДНЯЯ ПАРТИЯ». */
  label: string;
  /** Правый верхний угол: «раунд 4 из 5»; null — ничего не показывать. */
  meta: string | null;
  score: string;
  note: string;
  tone: GameStatusTone;
  testID: string;
};

// Тревожный ярлык — томатный: по DESIGN.md этим цветом говорят об опасности
// и незавершённости, а не об обычном статусе.
const labelColorByTone: Record<GameStatusTone, string> = {
  alert: 'text-tomato-deep',
  calm: 'text-cocoa',
};

/** LAUNCH-02/03: карточка последней или недоигранной партии. */
export const GameStatusCard: FC<GameStatusCardProps> = ({
  label,
  meta,
  score,
  note,
  tone,
  testID,
}) => (
  <Card
    testID={testID}
    tilt={tone === 'alert' ? 'right' : 'none'}
    variant={tone === 'alert' ? 'accent' : 'default'}
  >
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between">
        <Text className={`font-body-extrabold text-label ${labelColorByTone[tone]}`}>{label}</Text>
        {meta !== null && <Text className="font-body-bold text-body-sm text-cocoa">{meta}</Text>}
      </View>
      <Text className="font-display text-display-sm text-ink" testID={`${testID}-score`}>
        {score}
      </Text>
      <Text className="font-body text-sm text-cocoa">{note}</Text>
    </View>
  </Card>
);
