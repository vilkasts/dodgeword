import type { FC } from 'react';
import { useEffect, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Path, Svg } from 'react-native-svg';

import { SpoilerVeil } from '@/components/game/spoiler-veil';
import { SVG_COLORS } from '@/components/ui/svg-colors';

/**
 * `chip` — маленькая плашка по ширине слова (демка главного экрана);
 * `tile` — плитка списка мин у судьи.
 */
type MinePlateVariant = 'chip' | 'tile';

type MinePlateProps = {
  label: string;
  variant?: MinePlateVariant;
  /**
   * Слово закрыто плёнкой: мина видна и по-прежнему мина, но что на ней
   * написано — нет. Снимается вместе со стартом хода (§6 экран 3).
   */
  isVeiled?: boolean;
  /**
   * Мина рвётся прямо сейчас: дрожь и вспышка. Отдельно от `isSpent`, потому
   * что в `NORMAL`/`HARDCORE` подрыв ещё переспрашивают — анимация идёт под
   * приезжающей модалкой, а потухнет мина только после согласия (правила 1.16).
   */
  isBlasting?: boolean;
  /**
   * Мина больше не стреляет: сработала (EASY) или снята разминированием —
   * для судьи это одно и то же (правила 1.18). Цвет уходит, слово перечёркнуто.
   */
  isSpent?: boolean;
};

const surfaceByVariant: Record<MinePlateVariant, string> = {
  chip: 'rounded-full px-3 py-1.5',
  // Высота фиксирована, ширину задаёт слово: одинаковые плитки читались бы
  // клавиатурой, а разные — россыпью мин, которая тут и нужна.
  // 36 и 13 — прежние 56 и 20, уменьшенные в полтора раза (просьба 2026-09-23).
  tile: 'h-9 items-center justify-center rounded-full px-3.25',
};

const labelByVariant: Record<MinePlateVariant, string> = {
  chip: 'font-display text-body-md',
  // Кегль не делится на полтора: 11 px судья с расстояния вытянутой руки
  // не прочтёт, поэтому 17 → 15.
  tile: 'font-display text-body-md',
};

type PlateSize = { width: number; height: number };

// Рожок якорной мины — короткий столбик, чуть расширяющийся к торцу, обведённый
// той же линией, что и корпус, и залитый тем же цветом. Не треугольник: у мины
// рожки тупые, острыми их рисуют только в мультфильмах.
const HORN_LENGTH = 8;
const HORN_BASE_HALF = 2.4;
const HORN_TIP_HALF = 3.2;
/** Насколько основание уходит внутрь корпуса: там линия прячется под заливкой. */
const HORN_INSET = 4;
const HORN_STROKE = 2;
/** Желаемый шаг между рожками на прямой стороне; по нему считается их число. */
const HORN_SPACING = 26;
const HORNS_MIN_PER_EDGE = 1;
/**
 * Углы рожков на закруглении, от направления «вправо» по часовой стрелке.
 * Закругления — половина контура плашки, и без них рожки толпились бы на
 * прямых сторонах, оставляя торцы лысыми.
 */
const CAP_HORN_ANGLES = [-55, 0, 55];
/** Поля холста: длина рожка плюс его обводка, иначе торец подрежется краем. */
const CANVAS_PAD = HORN_LENGTH + HORN_STROKE;

/**
 * Подрыв: три быстрых колебания, вспышка и осадка. Трещины «как у яйца» не
 * рисуем — это анимация SVG-пути, дорогая и на плитке в 56 пикселей
 * нечитаемая. Дрожь читается и в четверть секунды.
 */
const SHAKE_PX = 3;
const SHAKE_STEP_MS = 45;
const FLASH_MS = 90;
/** Сколько всего длится подрыв: экран придерживает переход ровно на столько. */
export const MINE_BLAST_MS = SHAKE_STEP_MS * 5 + FLASH_MS;

/** Точка в координатах Svg: холст больше плашки на поле с каждой стороны. */
const point = (x: number, y: number): string =>
  `${(x + CANVAS_PAD).toFixed(1)} ${(y + CANVAS_PAD).toFixed(1)}`;

/** Столбик от точки на контуре плашки наружу по нормали. */
const horn = (x: number, y: number, normalX: number, normalY: number): string => {
  // Касательная — нормаль, повёрнутая на 90 градусов.
  const tangentX = -normalY;
  const tangentY = normalX;
  const baseX = x - normalX * HORN_INSET;
  const baseY = y - normalY * HORN_INSET;
  const tipX = x + normalX * HORN_LENGTH;
  const tipY = y + normalY * HORN_LENGTH;

  return [
    `M ${point(baseX + tangentX * HORN_BASE_HALF, baseY + tangentY * HORN_BASE_HALF)}`,
    `L ${point(tipX + tangentX * HORN_TIP_HALF, tipY + tangentY * HORN_TIP_HALF)}`,
    `L ${point(tipX - tangentX * HORN_TIP_HALF, tipY - tangentY * HORN_TIP_HALF)}`,
    `L ${point(baseX - tangentX * HORN_BASE_HALF, baseY - tangentY * HORN_BASE_HALF)}`,
    'Z',
  ].join(' ');
};

const hornPaths = ({ width, height }: PlateSize): string[] => {
  const radius = height / 2;
  // Прямой участок между закруглениями: на него и садятся верхние рожки.
  const span = width - height;
  const perEdge = Math.max(HORNS_MIN_PER_EDGE, Math.round(span / HORN_SPACING));
  const paths: string[] = [];

  for (let i = 1; i <= perEdge; i += 1) {
    const x = radius + (span * i) / (perEdge + 1);

    paths.push(horn(x, 0, 0, -1));
    paths.push(horn(x, height, 0, 1));
  }

  for (const angle of CAP_HORN_ANGLES) {
    const radians = (angle * Math.PI) / 180;
    const normalX = Math.cos(radians);
    const normalY = Math.sin(radians);

    // Правое закругление, затем его зеркало — левое.
    paths.push(
      horn(width - radius + normalX * radius, radius + normalY * radius, normalX, normalY),
    );
    paths.push(horn(radius - normalX * radius, radius + normalY * radius, -normalX, normalY));
  }

  return paths;
};

/**
 * Слово-мина: плашка с рожками по контуру. Одна на демку главного экрана и на
 * список мин у судьи — рисунок мины в игре ровно один, различаются только
 * размеры (`variant`).
 *
 * Размер плашки задаёт текст, а он в каждом языке свой, поэтому рожки нельзя
 * нарисовать заранее: плашка сперва меряет себя через `onLayout`, и только
 * потом под неё кладётся холст. Холст идёт в разметке **до** плашки — так он
 * оказывается под ней, и основания рожков прячутся под непрозрачной заливкой.
 */
export const MinePlate: FC<MinePlateProps> = ({
  label,
  variant = 'chip',
  isVeiled = false,
  isBlasting = false,
  isSpent = false,
}) => {
  const [size, setSize] = useState<PlateSize | null>(null);
  const shake = useSharedValue(0);
  const flash = useSharedValue(0);
  const blastStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.get() }));

  // Анимация запускается из эффекта, а не из тела компонента: присваивание
  // shared value при рендере React Compiler отвергает — и он прав.
  useEffect(() => {
    if (!isBlasting) return;

    shake.set(
      withSequence(
        withTiming(-SHAKE_PX, { duration: SHAKE_STEP_MS }),
        withTiming(SHAKE_PX, { duration: SHAKE_STEP_MS }),
        withTiming(-SHAKE_PX, { duration: SHAKE_STEP_MS }),
        withTiming(SHAKE_PX, { duration: SHAKE_STEP_MS }),
        withTiming(0, { duration: SHAKE_STEP_MS }),
      ),
    );
    flash.set(
      withSequence(withTiming(1, { duration: FLASH_MS }), withTiming(0, { duration: FLASH_MS })),
    );
  }, [flash, isBlasting, shake]);

  const handleLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;

    if (size !== null && size.width === width && size.height === height) return;

    setSize({ width, height });
  };

  return (
    <Animated.View style={blastStyle}>
      {size !== null && (
        <View className="absolute" style={{ left: -CANVAS_PAD, top: -CANVAS_PAD }}>
          <Svg height={size.height + CANVAS_PAD * 2} width={size.width + CANVAS_PAD * 2}>
            {hornPaths(size).map((path) => (
              <Path
                d={path}
                fill={isSpent ? SVG_COLORS.butter : SVG_COLORS.blast}
                key={path}
                stroke={isSpent ? SVG_COLORS.sand : SVG_COLORS.ink}
                strokeLinejoin="round"
                strokeWidth={HORN_STROKE}
              />
            ))}
          </Svg>
        </View>
      )}

      <View
        className={`border-2 ${surfaceByVariant[variant]} ${
          isSpent ? 'border-sand bg-butter' : 'border-ink bg-blast'
        }`}
        key={isSpent ? 'spent' : 'armed'}
        onLayout={handleLayout}
      >
        <Text
          className={`${labelByVariant[variant]} ${
            isSpent ? 'text-sand line-through' : 'text-tomato-deep'
          }`}
          numberOfLines={1}
        >
          {label}
        </Text>

        {/* Плёнка поверх слова, а не вместо него: ширину плитки по-прежнему
            задаёт само слово, поэтому мины стоят россыпью разной длины и до
            старта. Розовая в тон мине, а не серая: мина без слова обязана
            читаться миной. */}
        {isVeiled && (
          <View className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
            <SpoilerVeil isFull tone="mine" />
          </View>
        )}

        {/* Вспышка подрыва: чистый томатный поверх плашки на треть мгновения.
            Отдельным слоем, а не сменой класса заливки — смена цветового класса
            безопасна, но заливка нужна **поверх** слова, а не под ним. */}
        <Animated.View
          className="pointer-events-none absolute inset-0 rounded-full bg-tomato"
          style={flashStyle}
        />
      </View>
    </Animated.View>
  );
};
