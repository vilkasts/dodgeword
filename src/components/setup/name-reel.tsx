import { type FC, useCallback, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type NameReelProps = {
  items: readonly string[];
  /** Позиция слова, на котором барабан обязан остановиться. */
  targetIndex: number;
  /** Меняется на каждую прокрутку; ноль — первый показ без анимации. */
  spinToken: number;
  /** Сколько слов промотать: у барабанов разный темп, чтобы они не шли в ногу. */
  spinSteps?: number;
  durationMs?: number;
  /** Вызывается, когда лента доехала: до этого результат показывать нельзя. */
  onSettled?: () => void;
  testID: string;
};

const ROW_HEIGHT = 44;
const VISIBLE_ROWS = 3;
/** Значения по умолчанию; экран задаёт свои, чтобы барабаны вставали не разом. */
const DEFAULT_SPIN_STEPS = 14;
const DEFAULT_DURATION_MS = 1200;
/** Мягкий выход без длинного хвоста: лента именно доезжает, а не дёргается. */
const SPIN_EASING = Easing.bezier(0.15, 0.6, 0.15, 1);
/** Токен, с которого барабан начинает жизнь: всё, что больше, — прокрутка. */
const FIRST_SHOW_TOKEN = 0;

const wrap = (index: number, length: number): number => ((index % length) + length) % length;

/**
 * Лента слов барабана: одна строка над центром, центр, и запас снизу на всю
 * прокрутку. Строится один раз на прокрутку и дальше не меняется.
 */
const buildStrip = (
  items: readonly string[],
  centerIndex: number,
  travelRows: number,
): readonly string[] =>
  Array.from({ length: travelRows + VISIBLE_ROWS }, (_, row) => {
    const index = wrap(centerIndex - travelRows + row - 1, items.length);

    return items[index] ?? '';
  });

/**
 * Барабан названия (§4 п.1, SETUP-05): крутится сам, свободного кручения
 * пальцем нет — ручного ввода названий не существует.
 *
 * Слово, на котором барабан встанет, известно заранее: его выдал `src/game`,
 * анимация лишь доигрывает путь до него.
 *
 * Лента едет **одним** движением по UI-потоку: ни один кадр не ждёт React.
 * Прежняя версия меняла слово через состояние на каждом шаге, и на границе
 * шага один кадр показывал старое слово на новом месте — это и читалось как
 * рывок в конце, где шаги самые медленные.
 */
export const NameReel: FC<NameReelProps> = ({
  items,
  targetIndex,
  spinToken,
  spinSteps = DEFAULT_SPIN_STEPS,
  durationMs = DEFAULT_DURATION_MS,
  onSettled,
  testID,
}) => {
  const [strip, setStrip] = useState(() => buildStrip(items, targetIndex, 0));
  const travel = useSharedValue(0);
  // Ноль означает «ещё не крутили»: барабан с ненулевым токеном прокручивается
  // на первом же показе. Отсюда первая команда получает ту же анимацию, что и
  // вторая, — без этого лента молча вставала на готовое слово.
  const lastToken = useRef(FIRST_SHOW_TOKEN);
  const lastTarget = useRef(targetIndex);
  // Колбэк живёт в ref: иначе новая стрелка от экрана перезапускала бы прокрутку.
  const onSettledRef = useRef(onSettled);

  useEffect(() => {
    onSettledRef.current = onSettled;
  }, [onSettled]);

  /**
   * Worklet не может читать ref: он захватывает замыкание по значению при
   * создании и не видит более поздних присваиваний. Поэтому за ним идёт
   * **стабильная** функция, а ref читается уже на JS-потоке — иначе после
   * смены команды барабан звал бы колбэк, созданный для прежней.
   */
  const notifySettled = useCallback(() => onSettledRef.current?.(), []);

  useEffect(() => {
    // Без новой прокрутки слово меняется только возвратом к уже выбранному
    // названию (SETUP-10): лента встаёт на него сразу, без анимации.
    if (lastToken.current === spinToken) {
      if (lastTarget.current === targetIndex) return;

      lastTarget.current = targetIndex;
      setStrip(buildStrip(items, targetIndex, 0));
      travel.value = 0;

      return;
    }

    lastToken.current = spinToken;
    lastTarget.current = targetIndex;
    setStrip(buildStrip(items, targetIndex, spinSteps));
    travel.value = 0;
    travel.value = withTiming(
      spinSteps * ROW_HEIGHT,
      { duration: durationMs, easing: SPIN_EASING },
      (isFinished) => {
        'worklet';

        if (isFinished === true) runOnJS(notifySettled)();
      },
    );
  }, [durationMs, items, notifySettled, spinSteps, spinToken, targetIndex, travel]);

  // Лента строится так, что при travel = 0 в центре стоит первое слово
  // прокрутки, а при travel = SPIN_STEPS × ROW_HEIGHT — искомое.
  const stripStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -travel.value }],
  }));

  return (
    <View
      className="flex-1 overflow-hidden"
      style={{ height: ROW_HEIGHT * VISIBLE_ROWS }}
      testID={testID}
    >
      <Animated.View style={stripStyle}>
        {strip.map((word, row) => (
          <View
            className="items-center justify-center"
            key={`${word}-${row}`}
            style={{ height: ROW_HEIGHT }}
          >
            <Text className="font-display text-display-sm text-ink">{word}</Text>
          </View>
        ))}
      </Animated.View>

      {/* Края ленты гаснут в цвет карточки — так центр читается как выбранный. */}
      <View
        className="absolute inset-x-0 top-0 bg-cream/80"
        pointerEvents="none"
        style={{ height: ROW_HEIGHT }}
      />
      <View
        className="absolute inset-x-0 bottom-0 bg-cream/80"
        pointerEvents="none"
        style={{ height: ROW_HEIGHT }}
      />
    </View>
  );
};
