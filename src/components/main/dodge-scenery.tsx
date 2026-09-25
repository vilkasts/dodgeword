import type { FC } from 'react';
import { Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Ellipse, Path, Svg } from 'react-native-svg';

import {
  LOOP_SEC,
  MINES,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  badgePose,
  minePose,
  printPose,
} from '@/components/main/dodge-motion';
import { MinePlate } from '@/components/ui/mine-plate';
import { SVG_COLORS } from '@/components/ui/svg-colors';

type ProgressProps = { progress: SharedValue<number> };

const loopSecOf = (progress: number): number => {
  'worklet';

  return progress * LOOP_SEC;
};

// ─── Следы лап ─────────────────────────────────────────────────────────────

const PRINT_SIZE = 10;
const PRINT_HALF = PRINT_SIZE / 2;

type PawPrintProps = ProgressProps & { slot: number };

/** Отпечаток лапы: подушечка и три пальца, гаснет за полторы секунды. */
export const PawPrint: FC<PawPrintProps> = ({ progress, slot }) => {
  const style = useAnimatedStyle(() => {
    const pose = printPose(loopSecOf(progress.get()), slot);

    return {
      opacity: pose.opacity,
      transform: [
        { translateX: pose.x - PRINT_HALF },
        { translateY: pose.y - PRINT_HALF },
        { rotate: `${pose.angle}deg` },
      ],
    };
  });

  return (
    <Animated.View className="absolute left-0 top-0" style={style}>
      <Svg height={PRINT_SIZE} viewBox="-5 -5 10 10" width={PRINT_SIZE}>
        <Ellipse cx={0} cy={1.6} fill={SVG_COLORS.ink} rx={2.6} ry={2.1} />
        <Circle cx={-2.4} cy={-1.8} fill={SVG_COLORS.ink} r={1.05} />
        <Circle cx={0} cy={-2.7} fill={SVG_COLORS.ink} r={1.05} />
        <Circle cx={2.4} cy={-1.8} fill={SVG_COLORS.ink} r={1.05} />
      </Svg>
    </Animated.View>
  );
};

// ─── Мина ──────────────────────────────────────────────────────────────────

/** Коробка вокруг центра мины: мина сама решает свою ширину по слову. */
const MINE_BOX_WIDTH = 170;
const MINE_BOX_HEIGHT = 70;
/** Оценка полуширины по слову — только чтобы понять, близко ли кот. */
const mineHalfWidth = (word: string): number => Math.max(58, word.length * 10.5 + 30) / 2;
/** Фазы дыхания разнесены, иначе мины качались бы хором. */
const BREATH_PHASE_STEP = 1.3;

type DemoMineProps = ProgressProps & { index: number; label: string };

/** Мина заставки — та же `MinePlate`, что в игре; дышит и вздрагивает. */
export const DemoMine: FC<DemoMineProps> = ({ progress, index, label }) => {
  const mine = MINES[index];
  const halfWidth = mineHalfWidth(label);
  const phase = index * BREATH_PHASE_STEP;

  const style = useAnimatedStyle(() => {
    if (mine === undefined) return {};

    const pose = minePose(loopSecOf(progress.get()), {
      x: mine.x,
      y: mine.y,
      tilt: mine.tilt,
      halfWidth,
      phase,
    });

    return {
      transform: [{ translateY: pose.lift }, { rotate: `${pose.tilt}deg` }, { scale: pose.scale }],
    };
  });

  if (mine === undefined) return null;

  return (
    <View
      className="absolute items-center justify-center"
      style={{
        left: mine.x * STAGE_WIDTH - MINE_BOX_WIDTH / 2,
        top: mine.y * STAGE_HEIGHT - MINE_BOX_HEIGHT / 2,
        width: MINE_BOX_WIDTH,
        height: MINE_BOX_HEIGHT,
      }}
    >
      <Animated.View style={style}>
        <MinePlate label={label} />
      </Animated.View>
    </View>
  );
};

// ─── «Было близко!» ────────────────────────────────────────────────────────

/** Центр надписи в долях сцены и её наклон. */
const BADGE_X = 0.45;
const BADGE_Y = 0.52;
const BADGE_TILT = -8;

/** Искры вокруг надписи: [x, y, радиус] от её центра. */
const SPARKS = [
  [-74, -22, 6],
  [72, -24, 5],
  [80, 16, 4],
  [-80, 18, 4],
] as const;
const SPARK_PINCH = 0.2;
const SPARKS_WIDTH = 180;
const SPARKS_HEIGHT = 60;

/** Четырёхлучевая звёздочка: вершины на радиусе, изгибы стянуты к центру. */
const sparkPath = ([x, y, r]: readonly [number, number, number]): string => {
  const q = r * SPARK_PINCH;

  return (
    `M${x} ${y - r} Q${x + q} ${y - q} ${x + r} ${y} Q${x + q} ${y + q} ${x} ${y + r} ` +
    `Q${x - q} ${y + q} ${x - r} ${y} Q${x - q} ${y - q} ${x} ${y - r} Z`
  );
};

type DodgeBadgeProps = ProgressProps & { label: string };

/**
 * Надпись между проходами: выпрыгивает с перелётом и пружинкой, вокруг искры.
 * Центрируется слоем во всю сцену, а не отступом: ширина у неё своя в каждом
 * языке, и посчитанный left увёл бы её вбок.
 */
export const DodgeBadge: FC<DodgeBadgeProps> = ({ progress, label }) => {
  const badgeStyle = useAnimatedStyle(() => {
    const pose = badgePose(loopSecOf(progress.get()));

    return {
      opacity: pose.opacity,
      transform: [
        { translateX: (BADGE_X - 0.5) * STAGE_WIDTH },
        { translateY: (BADGE_Y - 0.5) * STAGE_HEIGHT },
        { rotate: `${BADGE_TILT}deg` },
        { scale: pose.scale },
      ],
    };
  });

  const sparksStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgePose(loopSecOf(progress.get())).sparkScale }],
  }));

  return (
    <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
      <Animated.View className="items-center justify-center" style={badgeStyle}>
        <Animated.View className="absolute" style={sparksStyle}>
          <Svg
            height={SPARKS_HEIGHT}
            viewBox={`${-SPARKS_WIDTH / 2} ${-SPARKS_HEIGHT / 2} ${SPARKS_WIDTH} ${SPARKS_HEIGHT}`}
            width={SPARKS_WIDTH}
          >
            {SPARKS.map((spark) => (
              <Path
                d={sparkPath(spark)}
                fill={SVG_COLORS.honey}
                key={spark.join()}
                stroke={SVG_COLORS.ink}
                strokeLinejoin="round"
                strokeWidth={1.6}
              />
            ))}
          </Svg>
        </Animated.View>
        <View>
          <View className="absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-full bg-ink" />
          <View className="rounded-full border-2 border-ink bg-honey px-4 py-1.5">
            <Text className="font-display text-body-md text-ink">{label}</Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
};
