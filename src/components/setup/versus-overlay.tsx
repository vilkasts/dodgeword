import { type FC, useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Button } from '@/components/ui/button';
import { SwordIcon } from '@/components/ui/sword-icon';

type VersusOverlayProps = {
  firstName: string;
  secondName: string;
  caption: string;
  actionLabel: string;
  onNext: () => void;
  testID: string;
};

const SLIDE_IN_MS = 420;
const CLASH_DELAY_MS = 420;
const SHAKE_STEP_MS = 50;
const SHAKE_OFFSET = 4;
const SLIDE_DISTANCE = 140;
const SWORD_ANGLE = 30;
const SWORD_SIZE = 96;
const SPARKS = ['-left-6', '-right-6', '-top-6', '-bottom-6'] as const;

type NamePlateProps = { name: string; testID: string };

const NamePlate: FC<NamePlateProps> = ({ name, testID }) => (
  <View className="relative -rotate-1">
    <View className="absolute inset-0 translate-x-1 translate-y-1 rounded-btn bg-ink" />
    <View className="rounded-btn border-2 border-ink bg-honey px-6 py-3">
      <Text className="font-display text-display-sm text-ink" testID={testID}>
        {name}
      </Text>
    </View>
  </View>
);

/**
 * «Соперники готовы» — обе команды выбрали названия (SETUP-11).
 *
 * Мечи съезжаются и скрещиваются: удар рифмуется со штампом на предыдущем
 * шаге. Слой, а не маршрут, — иначе «назад» с экрана игроков вёл бы сюда.
 */
export const VersusOverlay: FC<VersusOverlayProps> = ({
  firstName,
  secondName,
  caption,
  actionLabel,
  onNext,
  testID,
}) => {
  const slide = useSharedValue(SLIDE_DISTANCE);
  const shake = useSharedValue(0);
  const sparkOpacity = useSharedValue(0);

  useEffect(() => {
    slide.value = withTiming(0, { duration: SLIDE_IN_MS, easing: Easing.out(Easing.cubic) });
    shake.value = withDelay(
      CLASH_DELAY_MS,
      withSequence(
        withTiming(-SHAKE_OFFSET, { duration: SHAKE_STEP_MS }),
        withTiming(SHAKE_OFFSET, { duration: SHAKE_STEP_MS }),
        withTiming(0, { duration: SHAKE_STEP_MS }),
      ),
    );
    sparkOpacity.value = withDelay(
      CLASH_DELAY_MS,
      withSequence(
        withTiming(1, { duration: SHAKE_STEP_MS }),
        withTiming(0, { duration: SHAKE_STEP_MS * 4 }),
      ),
    );
  }, [shake, slide, sparkOpacity]);

  const leftSwordStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -slide.value }, { rotate: `-${SWORD_ANGLE}deg` }],
  }));
  const rightSwordStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slide.value }, { rotate: `${SWORD_ANGLE}deg` }],
  }));
  const clashStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const sparkStyle = useAnimatedStyle(() => ({ opacity: sparkOpacity.value }));

  return (
    <View className="absolute inset-0 items-center justify-center gap-6 bg-butter" testID={testID}>
      <NamePlate name={firstName} testID={`${testID}-first`} />

      <Animated.View className="relative h-28 flex-row items-center" style={clashStyle}>
        {SPARKS.map((position) => (
          <Animated.View
            className={`absolute h-0.75 w-6 rounded-full bg-ink ${position}`}
            key={position}
            style={sparkStyle}
          />
        ))}
        <Animated.View style={leftSwordStyle}>
          <SwordIcon size={SWORD_SIZE} />
        </Animated.View>
        <Animated.View style={rightSwordStyle}>
          <SwordIcon size={SWORD_SIZE} />
        </Animated.View>
      </Animated.View>

      <NamePlate name={secondName} testID={`${testID}-second`} />

      <Text className="font-body-extrabold text-base text-cocoa">{caption}</Text>

      <View className="absolute inset-x-6 bottom-8">
        <Button label={actionLabel} testID={`${testID}-next`} onPress={onNext} />
      </View>
    </View>
  );
};
