import { type FC, useCallback, useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { HapticPressable } from '@/components/ui/haptic-pressable';

type CoinButtonProps = {
  label: string;
  /** Меняется на каждый бросок; ноль — первый показ без анимации. */
  spinToken: number;
  isDisabled: boolean;
  onPress: () => void;
  onSettled: () => void;
  testID: string;
};

const FULL_TURN = 360;
const TURNS = 4;
const SPIN_MS = 1200;
/** Разгон и торможение одним движением — так падает настоящая монета. */
const SPIN_EASING = Easing.inOut(Easing.cubic);
/**
 * Без перспективы `rotateX` не крутит, а сплющивает: элемент просто сжимается
 * по вертикали. С ней видно объём, и кнопка читается как монета.
 */
const PERSPECTIVE = 800;
const FADE_OUT_MS = 120;
const FADE_IN_MS = 180;
const LABEL_MIN_SCALE = 0.7;

/**
 * Кнопка-монета (§4 п.4, SETUP-04): нажатие бросает жребий, кнопка крутится
 * вдоль горизонтальной оси и встаёт ровно — обороты кратны полному кругу.
 *
 * Надпись гаснет на время броска: с 90° до 270° видна изнанка, и текст читался
 * бы зеркально. Заодно это решает, когда её подменять — она меняется, пока
 * невидима, поэтому результат приходит пропом сразу и не мелькает раньше
 * времени.
 *
 * Высота — как у остальных кнопок приложения (h-14): монета отличается
 * поведением, а не габаритом.
 */
export const CoinButton: FC<CoinButtonProps> = ({
  label,
  spinToken,
  isDisabled,
  onPress,
  onSettled,
  testID,
}) => {
  const spin = useSharedValue(0);
  const labelOpacity = useSharedValue(1);
  const lastToken = useRef(spinToken);
  // Колбэк живёт в ref: новая стрелка от экрана не должна перезапускать бросок.
  const onSettledRef = useRef(onSettled);

  useEffect(() => {
    onSettledRef.current = onSettled;
  }, [onSettled]);

  /**
   * Worklet не читает ref (он захватывает значение при создании), поэтому
   * между ними стоит **стабильная** функция, а ref читается на JS-потоке.
   */
  const notifySettled = useCallback(() => onSettledRef.current(), []);

  useEffect(() => {
    if (lastToken.current === spinToken) return;

    lastToken.current = spinToken;
    spin.value = 0;
    spin.value = withTiming(
      TURNS * FULL_TURN,
      { duration: SPIN_MS, easing: SPIN_EASING },
      (isFinished) => {
        'worklet';

        if (isFinished === true) runOnJS(notifySettled)();
      },
    );
    labelOpacity.value = withSequence(
      withTiming(0, { duration: FADE_OUT_MS }),
      withDelay(SPIN_MS - FADE_OUT_MS - FADE_IN_MS, withTiming(1, { duration: FADE_IN_MS })),
    );
  }, [labelOpacity, notifySettled, spin, spinToken]);

  const coinStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: PERSPECTIVE }, { rotateX: `${spin.value}deg` }],
  }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: labelOpacity.value }));

  return (
    <Animated.View className="relative h-14" style={coinStyle}>
      <View className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-btn bg-ink" />
      <HapticPressable
        accessibilityRole="button"
        accessibilityState={{ busy: isDisabled }}
        className="h-14 items-center justify-center rounded-btn border-2 border-ink bg-honey px-4"
        disabled={isDisabled}
        testID={testID}
        onPress={onPress}
      >
        {/* Длинное название команды («Ходят «Неуловимые Осьминоги»») сжимает
            кегль, а не переносится: кнопка держит высоту остальных кнопок. */}
        <Animated.Text
          adjustsFontSizeToFit
          className="text-center font-body-extrabold text-body-lg text-ink"
          minimumFontScale={LABEL_MIN_SCALE}
          numberOfLines={1}
          style={labelStyle}
        >
          {label}
        </Animated.Text>
      </HapticPressable>
    </Animated.View>
  );
};
