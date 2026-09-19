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

import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { SwordIcon } from '@/components/ui/sword-icon';

type VersusOverlayProps = {
  firstName: string;
  secondName: string;
  caption: string;
  actionLabel: string;
  backLabel: string;
  onNext: () => void;
  /** Слой непрозрачный: без своей стрелки уйти с него можно было бы только на Android. */
  onBack: () => void;
  testID: string;
};

const SLIDE_IN_MS = 420;
const CLASH_DELAY_MS = 420;
const SHAKE_STEP_MS = 50;
const SHAKE_OFFSET = 4;
const SLIDE_DISTANCE = 170;
const SWORD_ANGLE = 38;
const SWORD_SIZE = 150;
/* Поле, в котором мечи скрещиваются: чуть больше самого меча под наклоном. */
const CLASH_SIZE = { height: 190, width: 190 };
const SPARKS = [
  '-left-2 -top-2',
  '-right-2 -top-2',
  '-bottom-2 -left-2',
  '-bottom-2 -right-2',
] as const;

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
  backLabel,
  onNext,
  onBack,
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

  // Порядок важен: сначала поворот, потом сдвиг — тогда меч едет вдоль
  // собственного клинка, как выпад, а не по экрану вбок.
  const leftSwordStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `-${SWORD_ANGLE}deg` }, { translateY: slide.value }],
  }));
  const rightSwordStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${SWORD_ANGLE}deg` }, { translateY: slide.value }],
  }));
  const clashStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const sparkStyle = useAnimatedStyle(() => ({ opacity: sparkOpacity.value }));

  return (
    <View className="absolute inset-0 items-center justify-center gap-6 bg-butter" testID={testID}>
      {/* Слой лежит от края экрана, а не от его внутренней рамки: отступ 6
          ставит стрелку ровно туда же, где она стоит на самом экране. */}
      <View className="absolute left-6 top-6">
        <BackButton accessibilityLabel={backLabel} testID={`${testID}-back`} onPress={onBack} />
      </View>

      <NamePlate name={firstName} testID={`${testID}-first`} />

      {/* Мечи лежат друг на друге и повёрнуты в разные стороны: центр вида
          приходится на середину клинка, поэтому скрещиваются они лезвиями. */}
      <Animated.View
        className="relative items-center justify-center"
        style={[clashStyle, CLASH_SIZE]}
      >
        {SPARKS.map((position) => (
          <Animated.View
            className={`absolute h-0.75 w-7 rounded-full bg-ink ${position}`}
            key={position}
            style={sparkStyle}
          />
        ))}
        <Animated.View className="absolute" style={leftSwordStyle}>
          <SwordIcon size={SWORD_SIZE} />
        </Animated.View>
        <Animated.View className="absolute" style={rightSwordStyle}>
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
