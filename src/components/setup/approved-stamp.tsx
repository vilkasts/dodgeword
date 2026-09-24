import { type FC, useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { StampFrame } from '@/components/ui/stamp-frame';

type ApprovedStampProps = {
  label: string;
  /** Место на экране, измеренное onLayout (у названия — зверь): печать встаёт по его центру. */
  area: { top: number; height: number } | null;
  /** Крен оттиска: у второй команды — в другую сторону, как и её наклейка. */
  isTiltedRight: boolean;
  onDone: () => void;
  testID: string;
};

/** Косой оттиск: печать прикладывают под углом и доворачивают (решение 5.2.1). */
const PRESS_MS = 220;
const SETTLE_MS = 120;
const AUTO_DISMISS_MS = 1200;
const START_SCALE = 1.5;
const SETTLE_SCALE = 1.03;
const START_ANGLE = -14;
const FINAL_ANGLE = -5;
const STAMP_WIDTH = 280;
const STAMP_HEIGHT = 112;

/**
 * «ПРИНЯТО» — печать по подтверждённому названию (SETUP-11).
 *
 * Зелёный, а не красный: DESIGN.md отдаёт `tomato` опасности, а `leaf` успеху,
 * и одобрение — это успех. Печать стоит по центру экрана на прозрачном слое:
 * под ней виден сам экран, и она ничего не перекрывает по вертикали.
 */
export const ApprovedStamp: FC<ApprovedStampProps> = ({
  label,
  area,
  isTiltedRight,
  onDone,
  testID,
}) => {
  const tilt = isTiltedRight ? -1 : 1;
  const scale = useSharedValue(START_SCALE);
  const angle = useSharedValue(START_ANGLE * tilt);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: PRESS_MS, easing: Easing.out(Easing.quad) });
    angle.value = withTiming(FINAL_ANGLE * tilt, {
      duration: PRESS_MS,
      easing: Easing.out(Easing.cubic),
    });
    scale.value = withSequence(
      withTiming(SETTLE_SCALE, { duration: PRESS_MS, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: SETTLE_MS }),
    );

    const timer = setTimeout(onDone, AUTO_DISMISS_MS);

    return () => clearTimeout(timer);
  }, [angle, onDone, opacity, scale, tilt]);

  const stampStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }, { rotate: `${angle.value}deg` }],
  }));

  return (
    <Pressable className="absolute inset-0" testID={testID} onPress={onDone}>
      <Animated.View
        className="absolute items-center justify-center self-center"
        style={[
          stampStyle,
          { height: STAMP_HEIGHT, width: STAMP_WIDTH },
          // Пока зона не измерена, печать держится середины экрана.
          area === null
            ? { top: '50%', marginTop: -STAMP_HEIGHT / 2 }
            : { top: area.top + (area.height - STAMP_HEIGHT) / 2 },
        ]}
      >
        <View className="absolute inset-0">
          <StampFrame height={STAMP_HEIGHT} width={STAMP_WIDTH} />
        </View>
        <Text className="font-display text-display-lg text-leaf-deep">{label}</Text>
      </Animated.View>
    </Pressable>
  );
};
