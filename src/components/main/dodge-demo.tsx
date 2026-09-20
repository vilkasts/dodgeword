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

import { MineChip } from '@/components/main/mine-chip';
import { Cat } from '@/components/ui/cat';

export type DodgeDemoLabels = {
  /** Пять слов-ловушек к загаданному «кот»; порядок задаёт их места на сцене. */
  traps: readonly string[];
  /** Надпись между проходами: «Было близко!» / «Dodged it!». */
  badge: string;
};

/** Окно взгляда в долях такта: «от» включительно, «до» нет. */
type LookWindow = readonly [number, number];

type DodgeDemoProps = {
  labels: DodgeDemoLabels;
  /** Ширина во всю страницу: по ней и считается масштаб сцены. */
  availableWidth: number;
  /** Высота, доступная под сцену; лишнее по вертикали обрезается. */
  availableHeight: number;
};

/**
 * Сцена нарисована в своей системе координат 320×320 и целиком масштабируется
 * под ширину экрана. Считать раскладку от реального размера нельзя: зазоры
 * между котом и ловушками выверены в этих пикселях, и при пересчёте каждой
 * величины по отдельности они бы поехали.
 *
 * Масштаб берётся **только** от ширины, без ограничения сверху: сцена обязана
 * упираться в края экрана, иначе кот появлялся бы не из-за грани, а из
 * пустоты посреди страницы. Не влезшее по высоте обрезает родитель.
 */
const STAGE_SIZE = 320;
const CAT_SIZE = 84;
/** Половина кота: путь задан координатами центра, а View позиционируется углом. */
const CAT_OFFSET = CAT_SIZE / 2;

/**
 * Такт сложился из двух слагаемых: ход (4666 мс) и три остановки по секунде на
 * изломах. Менять его в отрыве от PATH нельзя: доли участков и окна взглядов
 * считались от этой суммы.
 */
const LOOP_MS = 7666;

/**
 * Тропа срисована с эскиза пользователя: ломаная в четыре прямых участка, без
 * скруглений. Кот входит из-за левой грани низко, взлетает к первой вершине,
 * срывается в ложбину, оттуда круто вверх ко второй вершине и уходит вниз за
 * правую грань. Углы участков 42, -55, 65 и -42 градуса.
 *
 * На каждом изломе координаты повторяются трижды — это и есть остановка: кот
 * секунду стоит на месте. Наклон держится прежним до предпоследней точки паузы
 * и перекидывается на новый за последние 20 мс: кот озирается, поворачивается
 * и только потом идёт.
 */
const PATH = [0, 0.1948, 0.3052, 0.3252, 0.4104, 0.5209, 0.5409, 0.7356, 0.8461, 0.8661, 1];
const PATH_X = [-64, 140, 140, 140, 180, 180, 180, 245, 245, 245, 384];
const PATH_Y = [300, 118, 118, 118, 176, 176, 176, 38, 38, 38, 162];
const PATH_TILT = [6, 6, 6, -8, -8, -8, 9, 9, 9, -6, -6];

/**
 * Надпись держится ровно между проходами: зажигается, когда кот скрылся за
 * правой гранью (0.9665), и гаснет, когда он показался из-за левой (0.035).
 * Окно перескакивает через конец такта, а шкала `interpolate` обязана строго
 * расти — поэтому оно записано двумя кусками, в начале и в конце массива.
 */
const BADGE_STOPS = [0, 0.034, 0.035, 0.9655, 0.9665, 1];
const BADGE_OPACITY = [1, 1, 0, 0, 1, 1];

/**
 * Испуг — внутри остановки в ложбине, где кот стоит в трёх пикселях от
 * единственного близкого слова.
 */
const SCARE_STOPS = [0.42, 0.421, 0.53, 0.531];
const SCARE_OPACITY = [0, 1, 1, 0];

/**
 * Взгляды по сторонам — в первой и третьей остановках; во второй коту не до
 * того. Края окон отстоят на одну тысячную такта: морда меняется мгновенно, а
 * не растворяется — на плавном переходе две полупрозрачные мордочки
 * просвечивали друг сквозь друга, и это читалось как мерцание. Два окна на
 * каждый глаз идут одним массивом: шкала `interpolate` обязана строго расти.
 */
const LOOK_LEFT_WINDOWS: readonly LookWindow[] = [
  [0.21, 0.25],
  [0.751, 0.791],
];
const LOOK_RIGHT_WINDOWS: readonly LookWindow[] = [
  [0.256, 0.296],
  [0.797, 0.837],
];

/**
 * Взгляд включается целиком или не включается вовсе: прозрачности между нулём
 * и единицей здесь быть не должно. Даже одна тысячная такта плавного перехода
 * иногда попадает ровно в кадр, две полупрозрачные мордочки просвечивают друг
 * сквозь друга — и это читается как мерцание.
 */
const isWithin = (value: number, windows: readonly LookWindow[]): number => {
  'worklet';

  for (const [from, to] of windows) {
    if (value >= from && value < to) return 1;
  }

  return 0;
};

/**
 * Места ловушек в координатах сцены; порядок — как в labels.traps. Слова
 * разбросаны по эскизу, и близко кот проходит у того, что в ложбине.
 */
const TRAPS = [
  { left: 125, top: 46, tilt: '-rotate-2' },
  { left: 72, top: 230, tilt: 'rotate-2' },
  { left: 238, top: 134, tilt: '-rotate-1' },
  { left: 18, top: 96, tilt: 'rotate-1' },
  { left: 188, top: 214, tilt: '-rotate-2' },
] as const;

/**
 * Мини-демка на пустом главном экране (LAUNCH-01): кот идёт между словами,
 * которые нельзя произносить, замирает на каждом повороте и у одного слова
 * проходит впритирку.
 *
 * Рамки и фона у сцены нет намеренно — это не карточка, а часть страницы:
 * кот выходит из-за одной грани экрана и уходит за другую.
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

  const scaredStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), SCARE_STOPS, SCARE_OPACITY, 'clamp'),
  }));

  const lookLeftStyle = useAnimatedStyle(() => ({
    opacity: isWithin(progress.get(), LOOK_LEFT_WINDOWS),
  }));

  const lookRightStyle = useAnimatedStyle(() => ({
    opacity: isWithin(progress.get(), LOOK_RIGHT_WINDOWS),
  }));

  /** Спокойная морда — остаток от трёх остальных: вместе они дают единицу. */
  const calmStyle = useAnimatedStyle(() => ({
    opacity:
      1 -
      interpolate(progress.get(), SCARE_STOPS, SCARE_OPACITY, 'clamp') -
      isWithin(progress.get(), LOOK_LEFT_WINDOWS) -
      isWithin(progress.get(), LOOK_RIGHT_WINDOWS),
  }));

  const scale = availableWidth / STAGE_SIZE;

  return (
    <View
      className="items-center justify-center overflow-hidden"
      style={{ width: availableWidth, height: Math.min(availableHeight, STAGE_SIZE * scale) }}
      testID="main.demo"
    >
      {/* Сцена всегда рисуется в эталонном размере, подгоняет её только scale. */}
      <View style={{ width: STAGE_SIZE, height: STAGE_SIZE, transform: [{ scale }] }}>
        {TRAPS.map((trap, index) => (
          <MineChip
            key={labels.traps[index] ?? index}
            label={labels.traps[index] ?? ''}
            left={trap.left}
            tilt={trap.tilt}
            top={trap.top}
          />
        ))}

        {/* Четыре морды друг на друге, а не смена настроения по состоянию:
            испуг и взгляды должны попадать в кадр, а любое состояние в React
            пришло бы позже и мимо UI-потока. */}
        <Animated.View className="absolute left-0 top-0" style={catStyle}>
          <Animated.View style={calmStyle}>
            <Cat mood="open" size={CAT_SIZE} />
          </Animated.View>
          <Animated.View className="absolute left-0 top-0" style={lookLeftStyle}>
            <Cat mood="look-left" size={CAT_SIZE} />
          </Animated.View>
          <Animated.View className="absolute left-0 top-0" style={lookRightStyle}>
            <Cat mood="look-right" size={CAT_SIZE} />
          </Animated.View>
          <Animated.View className="absolute left-0 top-0" style={scaredStyle}>
            <Cat mood="scared" size={CAT_SIZE} />
          </Animated.View>
        </Animated.View>

        {/* Надпись центрируется слоем во всю сцену, а не отступом: ширина у неё
            своя в каждом языке, и посчитанный left увёл бы её вбок. */}
        <Animated.View className="absolute inset-0 items-center justify-center" style={badgeStyle}>
          <View className="-translate-x-4 -rotate-2 rounded-full border-2 border-ink bg-honey px-4 py-2">
            <Text className="font-display text-body-lg text-ink">{labels.badge}</Text>
          </View>
        </Animated.View>
      </View>
    </View>
  );
};
