import type { FC } from 'react';
import { Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import {
  BADGE_CENTER,
  MINES,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  badgePose,
} from '@/components/main/dodge-motion';
import { MinePlate } from '@/components/ui/mine-plate';

/** Коробка вокруг центра мины: мина сама решает свою ширину по слову. */
const MINE_BOX_WIDTH = 170;
const MINE_BOX_HEIGHT = 70;

type DemoMineProps = { index: number; label: string };

/** Мина заставки — та же `MinePlate`, что в игре, неподвижная. */
export const DemoMine: FC<DemoMineProps> = ({ index, label }) => {
  const mine = MINES[index];

  if (mine === undefined) return null;

  return (
    <View
      className="absolute items-center justify-center"
      style={{
        left: mine.x - MINE_BOX_WIDTH / 2,
        top: mine.y - MINE_BOX_HEIGHT / 2,
        width: MINE_BOX_WIDTH,
        height: MINE_BOX_HEIGHT,
      }}
    >
      <View className={mine.tilt}>
        <MinePlate label={label} />
      </View>
    </View>
  );
};

type DodgeBadgeProps = { progress: SharedValue<number>; label: string };

/**
 * «Было близко!» между проходами. Центрируется слоем во всю сцену и сдвигом от
 * её середины, а не отступом: ширина надписи своя в каждом языке, и
 * посчитанный left увёл бы её вбок.
 */
export const DodgeBadge: FC<DodgeBadgeProps> = ({ progress, label }) => {
  const style = useAnimatedStyle(() => {
    const pose = badgePose(progress.get());

    return {
      opacity: pose.opacity,
      transform: [
        { translateX: BADGE_CENTER.x - STAGE_WIDTH / 2 },
        { translateY: BADGE_CENTER.y - STAGE_HEIGHT / 2 },
        { rotate: `${BADGE_CENTER.tilt}deg` },
        { scale: pose.scale },
      ],
    };
  });

  return (
    <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
      <Animated.View style={style}>
        <View className="absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-full bg-ink" />
        <View className="rounded-full border-2 border-ink bg-honey px-4 py-1.5">
          <Text className="font-display text-body-md text-ink">{label}</Text>
        </View>
      </Animated.View>
    </View>
  );
};
