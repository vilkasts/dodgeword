import type { FC } from 'react';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Cat } from '@/components/ui/cat';

export type DodgeDemoLabels = {
  /** Ярлык-капс над загаданным словом: «ОБЪЯСНЯЕТ». */
  explaining: string;
  /** Загаданное слово демки — «КОТ»; ловушки подобраны под него. */
  targetWord: string;
  /** Пять слов-ловушек; порядок задаёт их места на сцене. */
  traps: readonly string[];
  /** Вспышка в точке сближения: «Было близко!» / «Dodged it!». */
  badge: string;
};

type DodgeDemoProps = {
  labels: DodgeDemoLabels;
  /** Во что вписываться; сцена ужимается, если места меньше эталона. */
  availableWidth: number;
  availableHeight: number;
};

/**
 * Сцена нарисована в своей системе координат 320×420 и целиком масштабируется
 * под доступное место одним `scale`. Считать раскладку от реального размера
 * экрана нельзя: зазоры между котом и ловушками выверены в этих пикселях, и
 * при пересчёте по отдельности они бы поехали.
 */
const STAGE_WIDTH = 320;
const STAGE_HEIGHT = 420;
const CAT_SIZE = 104;
/** Половина кота: путь задан координатами центра, а View позиционируется углом. */
const CAT_OFFSET = CAT_SIZE / 2;

const LOOP_MS = 7000;

/**
 * Путь кота: доли такта и координаты его центра. Проверено скриптом против
 * рамок всех плашек — касаний нет, единственное сближение у четвёртой
 * ловушки (6 px) приходится ровно на 0.58.
 */
const PATH = [0, 0.18, 0.3, 0.42, 0.58, 0.7, 1];
const PATH_X = [-70, 60, 134, 134, 228, 270, 400];
const PATH_Y = [265, 265, 265, 186, 206, 186, 200];
/** Наклон в сторону движения; в точке сближения он нарочно мал — поворот
 * расширяет рамку, и на ±6° кот задел бы плашку. */
const PATH_TILT = [-2, -2, -7, 6, -2, 3, 0];

/** Вспышка бейджа: возникает в точке сближения и сразу гаснет. */
const BADGE_STOPS = [0.56, 0.59, 0.64, 0.68];
const BADGE_OPACITY = [0, 1, 1, 0];

/** Места ловушек в координатах сцены; порядок — как в `labels.traps`. */
const TRAPS = [
  { left: 14, top: 320, tilt: '-rotate-2' },
  { left: 150, top: 92, tilt: 'rotate-2' },
  { left: 2, top: 176, tilt: '-rotate-1' },
  { left: 190, top: 250, tilt: 'rotate-1' },
  { left: 150, top: 348, tilt: '-rotate-2' },
] as const;

const BADGE_POSITION = { left: 96, top: 296 };

/**
 * Мини-демка на пустом главном экране (LAUNCH-01): кот идёт между словами,
 * которые нельзя произносить, и у предпоследнего проходит впритирку.
 *
 * Не gif и не покадровая анимация: одна разделяемая величина на весь такт,
 * остальное — интерполяция на UI-потоке. Состояние в React не уходит ни разу,
 * иначе сцена рвалась бы на каждом кадре (CLAUDE.md, ловушки анимации).
 */
export const DodgeDemo: FC<DodgeDemoProps> = ({ labels, availableWidth, availableHeight }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withRepeat(withTiming(1, { duration: LOOP_MS, easing: Easing.linear }), -1, false),
    );
  }, [progress]);

  const catStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.get(), PATH, PATH_X) - CAT_OFFSET },
      { translateY: interpolate(progress.get(), PATH, PATH_Y) - CAT_OFFSET },
      { rotate: `${interpolate(progress.get(), PATH, PATH_TILT)}deg` },
    ],
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), BADGE_STOPS, BADGE_OPACITY, 'clamp'),
  }));

  const scale = Math.min(1, availableWidth / STAGE_WIDTH, availableHeight / STAGE_HEIGHT);

  return (
    <View
      className="items-center justify-center"
      style={{ width: STAGE_WIDTH * scale, height: STAGE_HEIGHT * scale }}
      testID="main.demo"
    >
      {/* Сцена всегда рисуется в эталонном размере, ужимает её только scale. */}
      <View
        className="overflow-hidden rounded-card-lg border-2 border-ink bg-cream"
        style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT, transform: [{ scale }] }}
      >
        <View className="absolute left-4 top-4 rounded-btn-sm border-2 border-ink bg-card px-3.5 py-2">
          <Text className="font-body-extrabold text-label uppercase text-cocoa">
            {labels.explaining}
          </Text>
          <Text className="font-display text-display-sm text-ink">{labels.targetWord}</Text>
        </View>

        {TRAPS.map((trap, index) => (
          <View
            className={`absolute rounded-full border-2 border-ink bg-blast px-3.5 py-1.5 ${trap.tilt}`}
            key={labels.traps[index] ?? index}
            style={{ left: trap.left, top: trap.top }}
          >
            <Text className="font-display text-body-lg text-tomato-deep">
              {labels.traps[index] ?? ''}
            </Text>
          </View>
        ))}

        <Animated.View className="absolute left-0 top-0" style={catStyle}>
          <Cat size={CAT_SIZE} />
        </Animated.View>

        <Animated.View
          className="absolute -rotate-2 rounded-full border-2 border-ink bg-honey px-4 py-2"
          style={[BADGE_POSITION, badgeStyle]}
        >
          <Text className="font-display text-body-lg text-ink">{labels.badge}</Text>
        </Animated.View>
      </View>
    </View>
  );
};
