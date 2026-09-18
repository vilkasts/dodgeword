import type { FC } from 'react';
import { Text, View } from 'react-native';

type TimerBarProps = {
  remainingSec: number;
  totalSec: number;
  testID: string;
};

const SECONDS_IN_MINUTE = 60;
const PERCENT = 100;

const formatRemaining = (totalSeconds: number): string => {
  const safeSeconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safeSeconds / SECONDS_IN_MINUTE);
  const seconds = safeSeconds % SECONDS_IN_MINUTE;

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
};

// Отсчёт здесь не ведётся: значение приходит пропсом от таймера на timestamp (§6).
export const TimerBar: FC<TimerBarProps> = ({ remainingSec, totalSec, testID }) => {
  const filledRatio = Math.min(1, Math.max(0, remainingSec / totalSec));

  return (
    <View className="flex-row items-center gap-3" testID={testID}>
      <View className="h-3.5 flex-1 overflow-hidden rounded-full border-2 border-ink bg-card">
        {/* Ширина — рантайм-значение, классом не выражается */}
        <View className="h-full bg-tomato" style={{ width: `${filledRatio * PERCENT}%` }} />
      </View>
      <Text className="font-display text-display-sm text-tomato-deep" testID={`${testID}-value`}>
        {formatRemaining(remainingSec)}
      </Text>
    </View>
  );
};
