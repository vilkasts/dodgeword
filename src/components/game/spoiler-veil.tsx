import type { FC } from 'react';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/** Три поля точек, вспыхивающих по очереди: рябь без анимации каждой точки. */
const LAYER_COUNT = 3;
const SPECKS_PER_LAYER = 40;
/** Период вспышки одного поля; фазы полей разведены на треть периода. */
const TWINKLE_MS = 640;
const SPECK_MIN_SIZE = 1;
const SPECK_MAX_SIZE = 2;
const SPECK_DIM_OPACITY = 0.15;
/** Мушки не просто мигают, а смещаются на пиксель-другой — иначе видна сетка. */
const DRIFT_PX = 2;

// Проценты, а не пиксели: плёнка растягивается по карточке, и узор вместе с ней.
// Шаблонный тип — требование RN: `left` принимает только число или `N%`.
type Speck = { left: `${number}%`; top: `${number}%`; size: number };

const createSpeck = (): Speck => ({
  left: `${Math.random() * 100}%`,
  top: `${Math.random() * 100}%`,
  size: SPECK_MIN_SIZE + Math.round(Math.random() * (SPECK_MAX_SIZE - SPECK_MIN_SIZE)),
});

// Поля строятся один раз на запуск: узор должен быть случайным, но не
// пересобираться на каждый рендер — иначе точки прыгают при любом обновлении.
const SPECK_LAYERS = Array.from({ length: LAYER_COUNT }, () =>
  Array.from({ length: SPECKS_PER_LAYER }, createSpeck),
);

type SpeckLayerProps = { specks: Speck[]; delayMs: number; speckClass: string };

const SpeckLayer: FC<SpeckLayerProps> = ({ specks, delayMs, speckClass }) => {
  const phase = useSharedValue(0);
  const layerStyle = useAnimatedStyle(() => ({
    opacity: SPECK_DIM_OPACITY + (1 - SPECK_DIM_OPACITY) * phase.get(),
    transform: [{ translateY: DRIFT_PX * (phase.get() - 0.5) }],
  }));

  // Запуск в эффекте, а не в теле: мутировать shared value во время рендера
  // React Compiler запрещает, и он прав — рендер должен оставаться чистым.
  useEffect(() => {
    phase.set(withDelay(delayMs, withRepeat(withTiming(1, { duration: TWINKLE_MS }), -1, true)));
  }, [delayMs, phase]);

  return (
    <Animated.View className="absolute inset-0" style={layerStyle}>
      {specks.map((speck) => (
        <View
          className={`absolute rounded-full ${speckClass}`}
          key={`${speck.left}-${speck.top}`}
          style={{ left: speck.left, top: speck.top, width: speck.size, height: speck.size }}
        />
      ))}
    </Animated.View>
  );
};

/**
 * Тон плёнки: `fog` — «никакой» серый на карточках-секретах, `mine` — розовый
 * в тон самой мине, с томатной рябью (просьба пользователя 2026-09-23: чистый
 * томатный кричал громче мин под ним). Второй нужен потому, что мина и без слова обязана читаться
 * миной: серая плашка поверх неё выглядела бы поломкой, а не секретом.
 */
type SpoilerTone = 'fog' | 'mine';

type SpoilerVeilProps = {
  tone?: SpoilerTone;
  /** Плёнка на всю плашку, а не наклейкой внутри карточки (мины). */
  isFull?: boolean;
};

const surfaceByTone: Record<SpoilerTone, string> = {
  fog: 'bg-fog',
  mine: 'bg-blast-veil',
};

// Белая рябь на розовом не видна — на мине она томатная.
const speckByTone: Record<SpoilerTone, string> = {
  fog: 'bg-card',
  mine: 'bg-tomato',
};

/**
 * Плёнка-спойлер: светло-серая плашка с мерцающими белыми мушками. Под ней
 * текст лежит обычным узлом и не читается совсем; снимает плёнку вызывающий —
 * анимацией прозрачности, «растворением» (`peek-card.tsx`).
 *
 * Размер — три четверти высоты и девять десятых ширины карточки: плашка чуть
 * меньше поля, на котором лежит, и потому читается как наклейка поверх текста,
 * а не как сама карточка. Слово под ней (`secret-word.tsx`) ограничено той же шириной.
 *
 * Нативный блюр (`expo-blur`) здесь не годится: на Android он размывает
 * подложку окна, а не соседний узел, и текст остаётся виден полностью.
 */
export const SpoilerVeil: FC<SpoilerVeilProps> = ({ tone = 'fog', isFull = false }) => (
  <View
    className={`overflow-hidden ${isFull ? 'h-full w-full rounded-full' : 'h-3/4 w-9/10 rounded-card'} ${surfaceByTone[tone]}`}
  >
    {SPECK_LAYERS.map((specks, index) => (
      <SpeckLayer
        delayMs={(index * TWINKLE_MS) / LAYER_COUNT}
        key={specks[0]?.left ?? index}
        speckClass={speckByTone[tone]}
        specks={specks}
      />
    ))}
  </View>
);
