import { type FC, useCallback, useEffect, useRef } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { ReelCell } from './reel-cell';
import { reelIndexAt, reelStepAt, reelTimeAt } from './reel-timing';
import { useReelStrip } from './use-reel-strip';

import { TEAM_ADJECTIVE_IDS, TEAM_NOUN_IDS, teamDisplayName } from '@/game';
import type { TeamNameLists } from '@/game';

type ReelSpin = { steps: number; durationMs: number };

type ReelNamePlateProps = {
  lists: TeamNameLists;
  adjectiveIndex: number;
  nounIndex: number;
  /** Те же объекты, что у барабанов: одинаковые шаги и время — один такт. */
  adjectiveSpin: ReelSpin;
  nounSpin: ReelSpin;
  spinToken: number;
  isTiltedLeft: boolean;
  /** Слово на барабане существительных дошло до центра — такт для вибрации. */
  onNounStep?: () => void;
  testID: string;
};

/** Высота строки — `lineHeight` у `text-display-sm` (tailwind.config.js). */
const ROW_HEIGHT = 26;
/** Токен, с которого наклейка начинает жизнь: всё, что больше, — прокрутка. */
const FIRST_SHOW_TOKEN = 0;
/**
 * В начале прокрутки слова идут каждые ~20 мс, быстрее, чем моторчик
 * успевает отщёлкнуть: такие такты сливаются в гул. Реже этого — пропуск.
 */
const MIN_TICK_GAP_MS = 35;

/** Моменты щелчков: слово барабана существительных встало в центр. */
const tickTimes = ({ steps, durationMs }: ReelSpin): readonly number[] => {
  const times: number[] = [];

  for (let step = 1; step <= steps; step += 1) {
    const time = reelTimeAt(steps, durationMs, step);
    const previous = times.at(-1);

    if (previous === undefined || time - previous >= MIN_TICK_GAP_MS) times.push(time);
  }

  return times;
};

/**
 * Наклейка с названием команды (§4 п.1, SETUP-05): пока барабаны крутятся,
 * через неё едет лента названий в темпе барабана существительных. Строка k —
 * целое название в момент, когда k-е слово правого барабана в центре: с
 * прилагательным, которое в тот же миг в центре левого. Порядок слов —
 * шаблон языка (`teamDisplayName`), поэтому строка — целое название, а не
 * два слова рядом.
 *
 * Ширина постоянная — во всю колонку: наклейка не дёргается от длины слов.
 * Названию, которое всё же не влезет, шрифт уменьшается, а не рвётся строка.
 */
export const ReelNamePlate: FC<ReelNamePlateProps> = ({
  lists,
  adjectiveIndex,
  nounIndex,
  adjectiveSpin,
  nounSpin,
  spinToken,
  isTiltedLeft,
  onNounStep,
  testID,
}) => {
  const build = useCallback(
    (steps: number): readonly string[] =>
      Array.from({ length: steps + 1 }, (_, step) => {
        const time = reelTimeAt(nounSpin.steps, nounSpin.durationMs, step);
        const adjectiveLeft =
          steps === 0
            ? 0
            : adjectiveSpin.steps - reelStepAt(adjectiveSpin.steps, adjectiveSpin.durationMs, time);

        return teamDisplayName(lists, {
          adjectiveId:
            TEAM_ADJECTIVE_IDS[
              reelIndexAt(adjectiveIndex, adjectiveLeft, TEAM_ADJECTIVE_IDS.length)
            ] ?? '',
          nounId: TEAM_NOUN_IDS[reelIndexAt(nounIndex, steps - step, TEAM_NOUN_IDS.length)] ?? '',
        });
      }),
    [adjectiveIndex, adjectiveSpin, lists, nounIndex, nounSpin],
  );
  const { strip, position } = useReelStrip({
    spinToken,
    targetKey: `${adjectiveIndex}-${nounIndex}`,
    steps: nounSpin.steps,
    durationMs: nounSpin.durationMs,
    build,
  });

  const onNounStepRef = useRef(onNounStep);

  useEffect(() => {
    onNounStepRef.current = onNounStep;
  }, [onNounStep]);

  // Щелчки — расписанием по той же кривой: лента едет по UI-потоку, и
  // спрашивать её о каждом слове значило бы пересекать потоки каждый кадр.
  useEffect(() => {
    if (spinToken === FIRST_SHOW_TOKEN) return;

    const timers = tickTimes(nounSpin).map((time) =>
      setTimeout(() => onNounStepRef.current?.(), time),
    );

    return () => timers.forEach(clearTimeout);
  }, [nounSpin, spinToken]);

  const stripStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -position.get() * ROW_HEIGHT }],
  }));

  return (
    // Наклейки команд кренятся в разные стороны — как и на слое мечей. Крен
    // задаётся ключом, а не сменой класса: NativeWind не переживает смену
    // класса-трансформации у живого элемента (nativewind#1536).
    <View
      className={isTiltedLeft ? 'relative w-full -rotate-1' : 'relative w-full rotate-1'}
      key={isTiltedLeft ? 'tilt-left' : 'tilt-right'}
    >
      <View className="absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-btn-sm bg-ink" />
      <View className="rounded-btn-sm border-2 border-ink bg-honey px-6 py-3">
        <View className="overflow-hidden" style={{ height: ROW_HEIGHT }}>
          <Animated.View style={stripStyle}>
            {strip.map((name, step) => (
              <ReelCell height={ROW_HEIGHT} key={step} position={position} step={step}>
                <Text
                  adjustsFontSizeToFit
                  className="font-display text-display-sm text-ink"
                  numberOfLines={1}
                  // Результат — последняя строка ленты: по ней e2e и читает название.
                  testID={step === strip.length - 1 ? testID : undefined}
                >
                  {name}
                </Text>
              </ReelCell>
            ))}
          </Animated.View>
        </View>
      </View>
    </View>
  );
};
