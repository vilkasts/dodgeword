import type { FC } from 'react';
import { View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { Ellipse, Svg } from 'react-native-svg';

import { DODGE_CAT_STARTLED } from '@/components/main/dodge-cat-shapes';
import { LOOP_SEC, catPose } from '@/components/main/dodge-motion';
import { CatDrawing, MascotCat } from '@/components/ui/mascot-cat';
import { CAT_VIEW_BOX } from '@/components/ui/mascot-cat-shapes';
import { SVG_COLORS } from '@/components/ui/svg-colors';

type DodgeCatProps = {
  /** Доля такта 0…1 — одна на всю сцену. */
  progress: SharedValue<number>;
};

/** Кот 2.0 в полтора раза крупнее холста 80: так он был в превью (×1.38). */
const CAT_WIDTH = 110;
const CAT_HEIGHT = (CAT_WIDTH * CAT_VIEW_BOX.height) / CAT_VIEW_BOX.width;

/** Тень под лапами: овал 52×9 на 36 ниже центра кота. */
const SHADOW_WIDTH = 60;
const SHADOW_HEIGHT = 12;
const SHADOW_RX = 26;
const SHADOW_RY = 4.5;
const SHADOW_BELOW = 36;
const SHADOW_OPACITY = 0.12;
/** В прыжке тень сжимается и бледнеет. */
const SHADOW_HOP_SHRINK = 5;
const SHADOW_HOP_FADE = 0.04;

const IS_SHOCKED = 0.5;
const loopSecOf = (progress: number): number => {
  'worklet';

  return progress * LOOP_SEC;
};

/**
 * Кот заставки: тень, тело вприпрыжку и две морды друг на друге — идёт
 * (`calm`) и испуган. Морды меняются мгновенно, без полупрозрачного перехода:
 * две морды на половине прозрачности просвечивают друг сквозь друга (CLAUDE.md
 * «Cross-fading two drawings of the same thing flickers»). Морда «идёт» в
 * превью — ровно `calm` кота 2.0, поэтому она берётся оттуда.
 */
export const DodgeCat: FC<DodgeCatProps> = ({ progress }) => {
  const shadowStyle = useAnimatedStyle(() => {
    const pose = catPose(loopSecOf(progress.get()));

    return {
      opacity: SHADOW_OPACITY - pose.hop * SHADOW_HOP_FADE,
      transform: [
        { translateX: pose.x - SHADOW_WIDTH / 2 },
        { translateY: pose.y + SHADOW_BELOW - SHADOW_HEIGHT / 2 },
        { scaleX: (SHADOW_RX - pose.hop * SHADOW_HOP_SHRINK) / SHADOW_RX },
      ],
    };
  });

  const bodyStyle = useAnimatedStyle(() => {
    const pose = catPose(loopSecOf(progress.get()));

    return {
      transform: [
        { translateX: pose.x - CAT_WIDTH / 2 },
        { translateY: pose.y - CAT_HEIGHT / 2 + pose.lift },
        { rotate: `${pose.tilt}deg` },
        { scaleX: 1 / pose.squash },
        { scaleY: pose.squash },
      ],
    };
  });

  const walkStyle = useAnimatedStyle(() => ({
    opacity: catPose(loopSecOf(progress.get())).shock > IS_SHOCKED ? 0 : 1,
  }));

  const startledStyle = useAnimatedStyle(() => {
    const pose = catPose(loopSecOf(progress.get()));

    return {
      opacity: pose.shock > IS_SHOCKED ? 1 : 0,
      transform: [{ scale: pose.startlePop }],
    };
  });

  return (
    <>
      <Animated.View className="absolute left-0 top-0" style={shadowStyle}>
        <Svg height={SHADOW_HEIGHT} width={SHADOW_WIDTH}>
          <Ellipse
            cx={SHADOW_WIDTH / 2}
            cy={SHADOW_HEIGHT / 2}
            fill={SVG_COLORS.ink}
            rx={SHADOW_RX}
            ry={SHADOW_RY}
          />
        </Svg>
      </Animated.View>

      <Animated.View className="absolute left-0 top-0" style={bodyStyle}>
        <Animated.View style={walkStyle}>
          <MascotCat emotion="calm" size={CAT_WIDTH} />
        </Animated.View>
        <View className="absolute inset-0">
          <Animated.View style={startledStyle}>
            <CatDrawing drawingKey="startled" shapes={DODGE_CAT_STARTLED} size={CAT_WIDTH} />
          </Animated.View>
        </View>
      </Animated.View>
    </>
  );
};
