import { type FC, useCallback } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { AnimalIcon } from '@/components/ui/animal-icon';

import { ReelCell } from './reel-cell';
import { reelIndexAt } from './reel-timing';
import { useReelStrip } from './use-reel-strip';

/**
 * На какую долю ячейки над окошком уходит растворение: целая ячейка уводила
 * зверя слишком высоко — он таял уже над подсказкой.
 */
const FADE_ABOVE = 0.5;

type AnimalReelProps = {
  /** Идентификаторы зверей в порядке ленты барабана существительных. */
  animalIds: readonly string[];
  /** Та же позиция, что у барабана существительных. */
  targetIndex: number;
  spinToken: number;
  /** Те же шаги и время, что у барабана существительных: иначе разойдутся. */
  spinSteps: number;
  durationMs: number;
  /** Сторона окошка; совпадает с классом `h-27 w-27`. */
  size: number;
  testID: string;
};

/**
 * Зверь, который крутится вместе с барабаном существительных (§4 п.1,
 * SETUP-05): в окошке всегда зверь того слова, что сейчас в центре барабана,
 * и встаёт он на зверя команды ровно тогда, когда барабан доезжает.
 *
 * Звери едут лентой вверх, как слова. Снизу край окошка резкий — оттуда
 * зверь выходит, проявляясь, а наверх лента уходит на полъячейки за
 * окошко и растворяется там: уехавший зверь тает, а не срезается.
 */
export const AnimalReel: FC<AnimalReelProps> = ({
  animalIds,
  targetIndex,
  spinToken,
  spinSteps,
  durationMs,
  size,
  testID,
}) => {
  const build = useCallback(
    (steps: number): readonly string[] =>
      Array.from(
        { length: steps + 1 },
        (_, step) => animalIds[reelIndexAt(targetIndex, steps - step, animalIds.length)] ?? '',
      ),
    [animalIds, targetIndex],
  );
  const { strip, position } = useReelStrip({
    spinToken,
    targetKey: String(targetIndex),
    steps: spinSteps,
    durationMs,
    build,
  });

  const stripStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -position.get() * size }],
  }));

  return (
    <View className="h-27 w-27" testID={testID}>
      {/* Окно выше места зверя на полъячейки и растёт вверх: эта полоса —
          зона, где уехавший зверь растворяется. Касаний оно не ловит. */}
      <View
        className="absolute inset-x-0 bottom-0 overflow-hidden"
        pointerEvents="none"
        style={{ height: size * (1 + FADE_ABOVE) }}
      >
        <Animated.View style={[{ top: size * FADE_ABOVE }, stripStyle]}>
          {strip.map((animalId, step) => (
            <ReelCell
              fadeAbove={FADE_ABOVE}
              height={size}
              key={step}
              position={position}
              step={step}
            >
              <AnimalIcon animalId={animalId} size={size} />
            </ReelCell>
          ))}
        </Animated.View>
      </View>
    </View>
  );
};
