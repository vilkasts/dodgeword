import { type FC, useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

type ApprovedStampProps = {
  label: string;
  onDone: () => void;
  testID: string;
};

/** Косой оттиск: штамп прикладывают под углом и доворачивают (решение 5.2.1). */
const PRESS_MS = 220;
const SETTLE_MS = 120;
const AUTO_DISMISS_MS = 1200;
const START_SCALE = 1.6;
const SETTLE_SCALE = 1.03;
const START_ANGLE = -14;
const FINAL_ANGLE = -5;

/**
 * «ПРИНЯТО» — печать по подтверждённому названию (SETUP-11).
 *
 * Зелёный, а не красный: DESIGN.md отдаёт `tomato` опасности, а `leaf` успеху,
 * и одобрение — это успех. Штамп стоит в пустой части экрана и ничего не
 * перекрывает: слой прозрачный, под ним виден сам экран.
 */
export const ApprovedStamp: FC<ApprovedStampProps> = ({ label, onDone, testID }) => {
  const scale = useSharedValue(START_SCALE);
  const angle = useSharedValue(START_ANGLE);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: PRESS_MS, easing: Easing.out(Easing.quad) });
    angle.value = withTiming(FINAL_ANGLE, { duration: PRESS_MS, easing: Easing.out(Easing.cubic) });
    scale.value = withSequence(
      withTiming(SETTLE_SCALE, { duration: PRESS_MS, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: SETTLE_MS }),
    );

    const timer = setTimeout(onDone, AUTO_DISMISS_MS);

    return () => clearTimeout(timer);
  }, [angle, onDone, opacity, scale]);

  const stampStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }, { rotate: `${angle.value}deg` }],
  }));

  return (
    <Pressable
      className="absolute inset-0 items-center justify-end pb-24"
      testID={testID}
      onPress={onDone}
    >
      <Animated.View
        className="rounded-btn-sm border-3 border-leaf-deep px-6 py-2"
        style={stampStyle}
      >
        <Text className="font-display text-display-sm text-leaf-deep">{label}</Text>
      </Animated.View>
    </Pressable>
  );
};
