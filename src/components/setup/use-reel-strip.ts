import { useEffect, useRef, useState } from 'react';
import { type SharedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { REEL_EASING } from './reel-timing';

type ReelStripOptions<T> = {
  spinToken: number;
  /** Меняется, когда без прокрутки нужно встать на другой результат (SETUP-10). */
  targetKey: string;
  steps: number;
  durationMs: number;
  /** Лента на `steps` шагов: последний элемент — результат. Ноль — только он. */
  build: (steps: number) => readonly T[];
};

/** Токен, с которого лента начинает жизнь: всё, что больше, — прокрутка. */
const FIRST_SHOW_TOKEN = 0;

/**
 * Лента для барабанов-спутников (зверь, наклейка): строится разом на
 * прокрутку и едет одним движением по UI-потоку — как в `NameReel`.
 * Кривая, время и число шагов те же, что у барабана, поэтому идут в такт.
 */
export const useReelStrip = <T>({
  spinToken,
  targetKey,
  steps,
  durationMs,
  build,
}: ReelStripOptions<T>): { strip: readonly T[]; position: SharedValue<number> } => {
  const [strip, setStrip] = useState(() => build(0));
  const position = useSharedValue(0);
  const lastToken = useRef(FIRST_SHOW_TOKEN);
  const lastTarget = useRef(targetKey);

  useEffect(() => {
    // Возврат к уже выбранному результату: лента встаёт на него сразу.
    if (lastToken.current === spinToken) {
      if (lastTarget.current === targetKey) return;

      lastTarget.current = targetKey;
      setStrip(build(0));
      position.set(0);

      return;
    }

    lastToken.current = spinToken;
    lastTarget.current = targetKey;
    setStrip(build(steps));
    position.set(0);
    position.set(withTiming(steps, { duration: durationMs, easing: REEL_EASING }));
  }, [build, durationMs, position, spinToken, steps, targetKey]);

  return { strip, position };
};
