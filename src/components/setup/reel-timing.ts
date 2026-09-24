import { Easing } from 'react-native-reanimated';

/**
 * Одна кривая на всё, что крутится на экране названия (§4 п.1, SETUP-05):
 * барабаны, зверь, слова наклейки и щелчки вибрации. Мягкий выход без
 * длинного хвоста — лента именно доезжает, а не дёргается.
 */
const REEL_CURVE = [0.15, 0.6, 0.15, 1] as const;

/** Для `withTiming` на UI-потоке. */
export const REEL_EASING = Easing.bezier(...REEL_CURVE);

/** Та же кривая функцией — для того, что считается на JS-потоке. */
const reelProgress = Easing.bezierFn(...REEL_CURVE);

/**
 * Какой шаг ленты стоит в центре через `elapsedMs` от старта. Округление —
 * как на глаз: слово считается «в центре», когда прошло половину строки.
 */
export const reelStepAt = (steps: number, durationMs: number, elapsedMs: number): number =>
  Math.round(steps * reelProgress(Math.min(1, elapsedMs / durationMs)));

export const wrapIndex = (index: number, length: number): number =>
  ((index % length) + length) % length;

/**
 * Позиция слова, стоящего в центре, когда до остановки осталось `remaining`
 * шагов: лента строится так, что на последнем шаге в центре — искомое.
 */
export const reelIndexAt = (targetIndex: number, remaining: number, length: number): number =>
  wrapIndex(targetIndex - remaining, length);

/** Точность обратного поиска: 20 делений пополам — доли миллисекунды. */
const SEARCH_ITERATIONS = 20;

/**
 * Обратное к `reelStepAt`: через сколько миллисекунд лента дойдёт до шага
 * `step` (дробный — середина между словами). Кривая монотонна, поэтому
 * хватает деления пополам.
 */
export const reelTimeAt = (steps: number, durationMs: number, step: number): number => {
  const target = step / steps;
  let low = 0;
  let high = 1;

  for (let i = 0; i < SEARCH_ITERATIONS; i += 1) {
    const middle = (low + high) / 2;

    if (reelProgress(middle) < target) low = middle;
    else high = middle;
  }

  return high * durationMs;
};
