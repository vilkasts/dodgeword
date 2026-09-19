import { type FC, useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

type TeamReadyOverlayProps = {
  /** Одна наклейка — команда подтвердила название; две — обе команды готовы. */
  names: readonly string[];
  caption: string;
  onDone: () => void;
  testID: string;
};

/** Наложение уходит само — телефон в этот момент передают из рук в руки. */
const AUTO_DISMISS_MS = 1400;
const FLY_IN_DISTANCE = 280;
const SPARK_DELAY_MS = 260;
const SHAKE_STEP_MS = 45;
const SHAKE_OFFSET = 5;
const SECOND_NAME_DELAY_MS = 180;
const SPARKS = ['left-top', 'right-top', 'left-bottom', 'right-bottom'] as const;

const sparkPositionClass: Record<(typeof SPARKS)[number], string> = {
  'left-top': '-left-4 -top-3 -rotate-12',
  'right-top': '-right-4 -top-3 rotate-12',
  'left-bottom': '-bottom-3 -left-4 rotate-12',
  'right-bottom': '-bottom-3 -right-4 -rotate-12',
};

type NameStampProps = {
  name: string;
  delayMs: number;
  testID: string;
};

/** Наклейка с названием: влетает сверху, бьётся о место и дрожит (DESIGN.md). */
const NameStamp: FC<NameStampProps> = ({ name, delayMs, testID }) => {
  const offsetY = useSharedValue(-FLY_IN_DISTANCE);
  const shakeX = useSharedValue(0);
  const sparkOpacity = useSharedValue(0);

  useEffect(() => {
    offsetY.value = withDelay(delayMs, withSpring(0, { damping: 9, stiffness: 180 }));
    shakeX.value = withDelay(
      delayMs + SPARK_DELAY_MS,
      withSequence(
        withTiming(-SHAKE_OFFSET, { duration: SHAKE_STEP_MS }),
        withTiming(SHAKE_OFFSET, { duration: SHAKE_STEP_MS }),
        withTiming(0, { duration: SHAKE_STEP_MS }),
      ),
    );
    sparkOpacity.value = withDelay(
      delayMs + SPARK_DELAY_MS,
      withTiming(1, { duration: SHAKE_STEP_MS * 2, easing: Easing.out(Easing.quad) }),
    );
  }, [delayMs, offsetY, shakeX, sparkOpacity]);

  const stampStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offsetY.value }, { translateX: shakeX.value }],
  }));
  const sparkStyle = useAnimatedStyle(() => ({ opacity: sparkOpacity.value }));

  return (
    <Animated.View className="relative -rotate-2" style={stampStyle} testID={testID}>
      {SPARKS.map((spark) => (
        <Animated.View
          className={`absolute h-0.75 w-5 rounded-full bg-ink ${sparkPositionClass[spark]}`}
          key={spark}
          style={sparkStyle}
        />
      ))}
      <View className="absolute inset-0 translate-x-1 translate-y-1 rounded-btn bg-ink" />
      <View className="rounded-btn border-2 border-ink bg-honey px-7 py-4">
        <Text className="font-display text-display-md text-ink">{name}</Text>
      </View>
    </Animated.View>
  );
};

/**
 * Празднование выбранного названия (SETUP-11). Слой, а не отдельный маршрут:
 * маршрут попал бы в стек навигации, и кнопка «назад» возвращала бы сюда.
 *
 * Тексты строятся так, чтобы название было подлежащим или именной частью —
 * §4 запрещает склонять названия команд.
 */
export const TeamReadyOverlay: FC<TeamReadyOverlayProps> = ({ names, caption, onDone, testID }) => {
  useEffect(() => {
    const timer = setTimeout(onDone, AUTO_DISMISS_MS);

    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <Pressable
      className="absolute inset-0 items-center justify-center gap-6 bg-butter"
      testID={testID}
      onPress={onDone}
    >
      {names.map((name, index) => (
        <View className="items-center gap-6" key={name}>
          {index > 0 && <Text className="font-display text-display-md text-tomato-deep">✕</Text>}
          <NameStamp
            delayMs={index * SECOND_NAME_DELAY_MS}
            name={name}
            testID={`${testID}-stamp-${index}`}
          />
        </View>
      ))}
      <Text className="font-body-extrabold text-base text-cocoa">{caption}</Text>
    </Pressable>
  );
};
