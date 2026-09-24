import { type FC, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AnimalIcon } from '@/components/ui/animal-icon';

import { REEL_EASING, reelIndexAt } from './reel-timing';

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

/** Токен, с которого барабан начинает жизнь: всё, что больше, — прокрутка. */
const FIRST_SHOW_TOKEN = 0;

/** Зверь каждого шага ленты: шаг k — слово, стоящее в центре барабана на шаге k. */
const buildStrip = (
  animalIds: readonly string[],
  targetIndex: number,
  steps: number,
): readonly string[] =>
  Array.from(
    { length: steps + 1 },
    (_, step) => animalIds[reelIndexAt(targetIndex, steps - step, animalIds.length)] ?? '',
  );

/**
 * Зверь, который крутится вместе с барабаном существительных (§4 п.1,
 * SETUP-05): в окошке всегда зверь того слова, что сейчас в центре барабана,
 * и встаёт он на зверя команды ровно тогда, когда барабан доезжает.
 *
 * Звери едут лентой вверх, как слова: непрерывное движение читается плавным,
 * а смена картинки на месте — скачками. Синхронность без общения потоков:
 * у ленты та же кривая, время и число шагов, что у барабана. Лента строится
 * разом на прокрутку и едет одним движением — как в `NameReel`.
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
  const [strip, setStrip] = useState(() => buildStrip(animalIds, targetIndex, 0));
  const position = useSharedValue(0);
  const lastToken = useRef(FIRST_SHOW_TOKEN);
  const lastTarget = useRef(targetIndex);

  useEffect(() => {
    // Возврат к уже выбранному названию (SETUP-10): зверь встаёт сразу.
    if (lastToken.current === spinToken) {
      if (lastTarget.current === targetIndex) return;

      lastTarget.current = targetIndex;
      setStrip(buildStrip(animalIds, targetIndex, 0));
      position.set(0);

      return;
    }

    lastToken.current = spinToken;
    lastTarget.current = targetIndex;
    setStrip(buildStrip(animalIds, targetIndex, spinSteps));
    position.set(0);
    position.set(withTiming(spinSteps, { duration: durationMs, easing: REEL_EASING }));
  }, [animalIds, durationMs, position, spinSteps, spinToken, targetIndex]);

  const stripStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -position.get() * size }],
  }));

  return (
    <View className="h-27 w-27 overflow-hidden" testID={testID}>
      <Animated.View style={stripStyle}>
        {/* Ячейка держит высоту сама: зверь без иконки не занимает места, и
            без неё лента съехала бы на строку. */}
        {strip.map((animalId, step) => (
          <View className="h-27 w-27" key={step}>
            <AnimalIcon animalId={animalId} size={size} />
          </View>
        ))}
      </Animated.View>
    </View>
  );
};
