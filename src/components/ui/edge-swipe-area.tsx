import type { FC } from 'react';
import { useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

type EdgeSwipeAreaProps = {
  /** Потянули от левого края — экран решает сам, что это значит. */
  onSwipe: () => void;
  testID?: string;
};

/** Ширина чувствительной полосы: у крестика отступ 24, они не пересекаются. */
const EDGE_WIDTH = 'w-5';
/** Сколько нужно протянуть, чтобы жест сработал, — короче случайного касания. */
const TRIGGER_DISTANCE = 60;

/**
 * Полоса у левой кромки, ловящая жест «назад».
 *
 * Нужна там, где родной жест стека выключен, но тянуть от края игрок всё равно
 * будет: на экране хода в углу крестик, а не стрелка, и жест обязан вести туда
 * же, куда крестик, — в подтверждение выхода, а не выбрасывать из партии молча.
 *
 * `runOnJS(true)` вместо обёртки `runOnJS`: колбэк и так живёт на JS-стороне,
 * и незачем гонять его через ворклет ради одного вызова.
 */
export const EdgeSwipeArea: FC<EdgeSwipeAreaProps> = ({ onSwipe, testID }) => {
  // Стабильная обёртка: без неё жест пересоздавался бы на каждую перерисовку.
  const handleSwipe = useCallback(() => onSwipe(), [onSwipe]);
  const gesture = useMemo(
    () => Gesture.Pan().activeOffsetX(TRIGGER_DISTANCE).runOnJS(true).onStart(handleSwipe),
    [handleSwipe],
  );

  return (
    <GestureDetector gesture={gesture}>
      <View className={`absolute bottom-0 left-0 top-0 ${EDGE_WIDTH}`} testID={testID} />
    </GestureDetector>
  );
};
