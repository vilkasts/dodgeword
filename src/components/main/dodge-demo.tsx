import type { FC } from 'react';
import { useEffect } from 'react';
import { View } from 'react-native';
import {
  Easing,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { DodgeCat } from '@/components/main/dodge-cat';
import { LOOP_MS, MINES, STAGE_HEIGHT, STAGE_WIDTH } from '@/components/main/dodge-motion';
import { DemoMine, DodgeBadge } from '@/components/main/dodge-scenery';

export type DodgeDemoLabels = {
  /** Пять мин к загаданному «кот»; порядок задаёт их места на сцене. */
  mines: readonly string[];
  /** Надпись между проходами: «Было близко!» / «Dodged it!». */
  badge: string;
};

type DodgeDemoProps = {
  labels: DodgeDemoLabels;
  /** Ширина во всю страницу: по ней и считается масштаб сцены. */
  availableWidth: number;
  /** Высота, доступная под сцену; лишнее по вертикали обрезается. */
  availableHeight: number;
};

/** С «уменьшением движения» кадр стоит: кот на первой вершине, смотрит влево. */
const STILL_PROGRESS = 0.19;

/**
 * Заставка пустого главного экрана (LAUNCH-01, 6.24): кот 2.0 идёт ломаной
 * между словами, которые нельзя произносить, на каждой вершине стреляет
 * глазами по сторонам, в ложбине проскакивает впритирку, а пока он за кадром —
 * «Было близко!».
 *
 * Сцена нарисована в своих координатах 360×390 и целиком подгоняется одним
 * `scale` по ширине, без ограничения сверху: кот обязан выходить из-за реальной
 * грани экрана. Не влезшее по высоте обрезает родитель.
 *
 * Одна разделяемая величина на весь такт, всё остальное — функции от неё на
 * UI-потоке (`dodge-motion.ts`). Состояние в React не уходит ни разу.
 */
export const DodgeDemo: FC<DodgeDemoProps> = ({ labels, availableWidth, availableHeight }) => {
  const progress = useSharedValue(STILL_PROGRESS);
  const isReducedMotion = useReducedMotion();

  useEffect(() => {
    if (isReducedMotion) return;

    progress.set(0);
    progress.set(
      withRepeat(withTiming(1, { duration: LOOP_MS, easing: Easing.linear }), -1, false),
    );
  }, [isReducedMotion, progress]);

  const scale = availableWidth / STAGE_WIDTH;

  return (
    <View
      className="items-center justify-center overflow-hidden"
      style={{ width: availableWidth, height: Math.min(availableHeight, STAGE_HEIGHT * scale) }}
      testID="main.demo"
    >
      {/* Сцена всегда рисуется в эталонном размере, подгоняет её только scale. */}
      <View style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT, transform: [{ scale }] }}>
        {MINES.map((_, index) => (
          <DemoMine
            index={index}
            key={labels.mines[index] ?? index}
            label={labels.mines[index] ?? ''}
          />
        ))}

        <DodgeCat progress={progress} />

        <DodgeBadge label={labels.badge} progress={progress} />
      </View>
    </View>
  );
};
