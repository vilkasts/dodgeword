import { type FC, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type NameReelProps = {
  items: readonly string[];
  /** Позиция слова, на котором барабан обязан остановиться. */
  targetIndex: number;
  /** Меняется на каждую прокрутку; ноль — первый показ без анимации. */
  spinToken: number;
  testID: string;
};

const ROW_HEIGHT = 44;
const VISIBLE_ROWS = 3;
/** Сколько слов проматывается за прокрутку — подобрано на глаз, §4 п.1 их не задаёт. */
const SPIN_STEPS = 14;
const SPIN_DURATION_MS = 1100;

const wrap = (index: number, length: number): number => ((index % length) + length) % length;

/**
 * Барабан названия (§4 п.1, SETUP-05): крутится сам, свободного кручения пальцем
 * нет — ручного ввода названий не существует, и барабан не должен создавать
 * иллюзию выбора.
 *
 * Слово, на котором барабан встанет, известно заранее: его выдал `src/game`,
 * анимация лишь доигрывает путь до него. Обратный порядок (сначала крутить,
 * потом смотреть, что выпало) увёл бы случайность в компонент.
 */
export const NameReel: FC<NameReelProps> = ({ items, targetIndex, spinToken, testID }) => {
  const [step, setStep] = useState(SPIN_STEPS);
  // Старт подбирается так, чтобы ровно через SPIN_STEPS шагов выпал target.
  const [startIndex, setStartIndex] = useState(() => wrap(targetIndex - SPIN_STEPS, items.length));
  const progress = useSharedValue(SPIN_STEPS);
  const lastToken = useRef(spinToken);

  useEffect(() => {
    if (lastToken.current === spinToken) return;

    lastToken.current = spinToken;
    setStartIndex(wrap(targetIndex - SPIN_STEPS, items.length));
    setStep(0);
    progress.value = 0;
    progress.value = withTiming(SPIN_STEPS, {
      duration: SPIN_DURATION_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [items.length, progress, spinToken, targetIndex]);

  useAnimatedReaction(
    () => Math.min(SPIN_STEPS, Math.floor(progress.value)),
    (current, previous) => {
      if (current !== previous) runOnJS(setStep)(current);
    },
  );

  // Между шагами лента едет непрерывно — иначе слова просто моргали бы.
  const stripStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -(progress.value % 1) * ROW_HEIGHT }],
  }));

  const visible = [0, 1, 2, 3].map((offset) => {
    const index = wrap(startIndex + step + offset - 1, items.length);

    return { key: `${index}-${offset}`, word: items[index] ?? '' };
  });

  return (
    <View
      className="flex-1 overflow-hidden"
      style={{ height: ROW_HEIGHT * VISIBLE_ROWS }}
      testID={testID}
    >
      <Animated.View style={stripStyle}>
        {visible.map(({ key, word }, position) => (
          <View className="items-center justify-center" key={key} style={{ height: ROW_HEIGHT }}>
            <Text
              className={
                position === 1
                  ? 'font-display text-display-sm text-ink'
                  : 'font-body-bold text-base text-sand'
              }
              testID={position === 1 ? `${testID}-value` : undefined}
            >
              {word}
            </Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
};
