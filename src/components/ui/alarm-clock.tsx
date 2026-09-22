import type { FC } from 'react';
import { useEffect } from 'react';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Circle, Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from './svg-colors';

type AlarmClockProps = {
  size?: number;
};

const VIEW_BOX_SIZE = 64;
const STROKE_WIDTH = 2.5;
// Колокольчики рисуются до корпуса: его круг подрезает их снизу, и остаются
// одни шапки — та же уловка, что с розовыми ушами кота.
const BELL_LEFT = { cx: '18', cy: '19', r: '7' };
const BELL_RIGHT = { cx: '46', cy: '19', r: '7' };
const HAMMER = 'M32 18 V12';
const HAMMER_KNOB = { cx: '32', cy: '10', r: '2' };
const BODY = { cx: '32', cy: '36', r: '17' };
const LEGS = ['M21 49 L17 55', 'M43 49 L47 55'];
// Обе стрелки у двенадцати — время вышло ровно сейчас.
const HANDS = ['M32 36 V24', 'M32 36 L37 39'];
const CENTER = { cx: '32', cy: '36', r: '1.6' };
// Звон: по две чёрточки с каждой стороны, как в комиксе.
const RING_LINES = ['M8 29 L3 26', 'M7 37 H2', 'M56 29 L61 26', 'M57 37 H62'];

// Звон — несколько быстрых качаний, затем будильник замирает: вечная тряска
// отвлекала бы от счёта, ради которого экран и открыт.
const SWING_DEG = 12;
const SWING_MS = 70;
const SWING_COUNT = 8;

/**
 * Звенящий будильник — реквизит итога «время вышло» (§6 экран 4, SCORE-04).
 * Томатный здесь по прямому назначению: это цвет таймеров (DESIGN.md «Палитра»).
 */
export const AlarmClock: FC<AlarmClockProps> = ({ size = VIEW_BOX_SIZE }) => {
  const swing = useSharedValue(0);
  const swingStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.get()}deg` }] }));

  // Анимация стартует из эффекта: присваивание shared value при рендере
  // React Compiler отвергает.
  useEffect(() => {
    swing.set(
      withSequence(
        withTiming(-SWING_DEG, { duration: SWING_MS }),
        withRepeat(withTiming(SWING_DEG, { duration: SWING_MS * 2 }), SWING_COUNT, true),
        withTiming(0, { duration: SWING_MS }),
      ),
    );
  }, [swing]);

  return (
    <Animated.View style={swingStyle}>
      <Svg
        fill="none"
        height={size}
        stroke={SVG_COLORS.ink}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={STROKE_WIDTH}
        viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
        width={size}
      >
        {RING_LINES.map((line) => (
          <Path d={line} key={line} />
        ))}
        {LEGS.map((leg) => (
          <Path d={leg} key={leg} />
        ))}
        <Path d={HAMMER} />
        <Circle cx={HAMMER_KNOB.cx} cy={HAMMER_KNOB.cy} fill={SVG_COLORS.ink} r={HAMMER_KNOB.r} />
        <Circle cx={BELL_LEFT.cx} cy={BELL_LEFT.cy} fill={SVG_COLORS.tomato} r={BELL_LEFT.r} />
        <Circle cx={BELL_RIGHT.cx} cy={BELL_RIGHT.cy} fill={SVG_COLORS.tomato} r={BELL_RIGHT.r} />
        <Circle cx={BODY.cx} cy={BODY.cy} fill={SVG_COLORS.card} r={BODY.r} />
        {HANDS.map((hand) => (
          <Path d={hand} key={hand} />
        ))}
        <Circle cx={CENTER.cx} cy={CENTER.cy} fill={SVG_COLORS.ink} r={CENTER.r} />
      </Svg>
    </Animated.View>
  );
};
