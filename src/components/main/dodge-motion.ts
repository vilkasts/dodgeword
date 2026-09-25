/**
 * Движение заставки главного экрана (6.24, LAUNCH-01) — чистые функции от
 * доли такта, все worklet: их считает UI-поток на каждом кадре, в React ничего
 * не уходит (CLAUDE.md «Don't cross threads per frame»).
 *
 * Перенесено из превью-артефакта «Звери для названий команд», блок «Заставка
 * на главный экран — версия 2, проще»: те же ключевые кадры, что там в CSS.
 * Кот идёт ломаной от вершины к вершине, на каждой стоит и стреляет глазами
 * влево-вправо; в ложбине между «хвостом» и «мурлыкой» у него открывается рот
 * «о»; за правой гранью он переносится к левой, пока скрыт.
 */

/** Сцена в своих координатах; на экран её подгоняет один `scale`. */
export const STAGE_WIDTH = 360;
export const STAGE_HEIGHT = 390;

/** Такт — как в превью. */
export const LOOP_MS = 7750;

/** Ход по отрезку: CSS `ease-in-out` — разгон и торможение. */
const EASE = [0.42, 0, 0.58, 1] as const;

type PathNode = readonly [number, number, number, boolean];

/**
 * Ключевые кадры пути: [доля такта, x, y, плавно ли к следующему]. Повтор
 * координат — стоянка на вершине. Отрезок 53.16 → 53.29 % — перенос за кадром
 * справа налево: мгновенный, кот в это время скрыт (`catOpacity`).
 */
const PATH: readonly PathNode[] = [
  [0, 204.1, 221.9, true],
  [0.0645, 204.1, 221.9, true],
  [0.1677, 234.0, 150.2, true],
  [0.2452, 234.0, 150.2, true],
  [0.3742, 312.1, 101.4, true],
  [0.4516, 312.1, 101.4, true],
  [0.5097, 410.4, 140.4, false],
  [0.5316, 410.4, 140.4, false],
  [0.5329, -57.6, 312.0, false],
  [0.5742, -57.6, 312.0, true],
  [0.6452, 39.6, 257.4, true],
  [0.7097, 39.6, 257.4, true],
  [0.8, 162.0, 159.9, true],
  [0.8774, 162.0, 159.9, true],
  [1, 204.1, 221.9, true],
];
const LAST_NODE: PathNode = [1, 204.1, 221.9, true];

/** Окно в долях такта: «от» включительно, «до» нет. */
type Window = readonly [number, number];

/** Пока кот переносится справа налево, его нет. */
const HIDDEN: readonly Window[] = [[0.5123, 0.5742]];
/** Рот «о» — проскочил впритирку; окно переходит через конец такта. */
const STARTLED: readonly Window[] = [
  [0, 0.0645],
  [0.9987, 1.0001],
];
/** Взгляды на вершинах: глаза не едут, а оказываются то левее, то правее. */
const LOOK_LEFT: readonly Window[] = [
  [0.1742, 0.2066],
  [0.4129, 0.4491],
  [0.6774, 0.7072],
  [0.8065, 0.8388],
];
const LOOK_RIGHT: readonly Window[] = [
  [0.2065, 0.2427],
  [0.3806, 0.413],
  [0.6516, 0.6775],
  [0.8387, 0.8749],
];

/**
 * «Было близко!» — между проходами, пока кота нет: появляется к 53.5 % такта,
 * держится до 58.7 % и гаснет к 61.3 %.
 */
const BADGE_STOPS = [0, 0.515, 0.535, 0.587, 0.613, 1];
const BADGE_OPACITY = [0, 0, 1, 1, 0, 0];
const BADGE_SCALE = [0.85, 0.85, 1, 1, 1, 1];
/** Центр надписи на сцене и её наклон. */
export const BADGE_CENTER = { x: 162, y: 203, tilt: -8 };

/**
 * Мины стоят на месте — их расставил соперник. Центр на сцене и класс
 * наклона (постоянный: у смонтированного элемента он не меняется). Порядок —
 * как в `labels.mines`.
 */
export const MINES = [
  { x: 56.5, y: 150.2, tilt: '-rotate-3' },
  { x: 170.3, y: 92.4, tilt: 'rotate-2' },
  { x: 308.5, y: 191.9, tilt: '-rotate-2' },
  { x: 110.5, y: 299.9, tilt: 'rotate-3' },
  { x: 261.7, y: 282.0, tilt: '-rotate-2' },
] as const;

const nodeAt = (index: number): PathNode => {
  'worklet';

  return PATH[Math.min(Math.max(index, 0), PATH.length - 1)] ?? LAST_NODE;
};

/** Кубическая Безье `ease-in-out`: x(t) решается Ньютоном, как в браузере. */
const NEWTON_STEPS = 8;
const bezierAt = (a: number, b: number, t: number): number => {
  'worklet';
  const u = 1 - t;

  return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
};
const bezierSlope = (a: number, b: number, t: number): number => {
  'worklet';
  const u = 1 - t;

  return 3 * u * u * a + 6 * u * t * (b - a) + 3 * t * t * (1 - b);
};
const easeInOut = (x: number): number => {
  'worklet';
  let t = x;

  for (let i = 0; i < NEWTON_STEPS; i++) {
    const slope = bezierSlope(EASE[0], EASE[2], t);

    if (slope === 0) break;

    t -= (bezierAt(EASE[0], EASE[2], t) - x) / slope;
  }

  return bezierAt(EASE[1], EASE[3], Math.min(1, Math.max(0, t)));
};

export type CatPoint = { x: number; y: number };

/** Где центр кота в долю такта. */
export const catPoint = (progress: number): CatPoint => {
  'worklet';

  for (let i = 0; i < PATH.length - 1; i++) {
    const from = nodeAt(i);
    const to = nodeAt(i + 1);

    if (progress <= to[0]) {
      const span = to[0] - from[0];
      const linear = span > 0 ? (progress - from[0]) / span : 1;
      const u = from[3] ? easeInOut(linear) : linear;

      return { x: from[1] + (to[1] - from[1]) * u, y: from[2] + (to[2] - from[2]) * u };
    }
  }

  return { x: LAST_NODE[1], y: LAST_NODE[2] };
};

/**
 * 1 внутри окна, 0 снаружи — без промежуточной прозрачности: две
 * полупрозрачные морды просвечивали бы друг сквозь друга (CLAUDE.md).
 */
const isWithin = (progress: number, windows: readonly Window[]): number => {
  'worklet';

  for (const [from, to] of windows) {
    if (progress >= from && progress < to) return 1;
  }

  return 0;
};

export type CatFaces = { walk: number; startled: number; lookLeft: number; lookRight: number };

/** Какая морда видна: ровно одна единица на четыре. */
export const catFaces = (progress: number): CatFaces => {
  'worklet';
  const startled = isWithin(progress, STARTLED);
  const lookLeft = startled === 1 ? 0 : isWithin(progress, LOOK_LEFT);
  const lookRight = startled === 1 || lookLeft === 1 ? 0 : isWithin(progress, LOOK_RIGHT);

  return { walk: 1 - startled - lookLeft - lookRight, startled, lookLeft, lookRight };
};

/** Кот скрыт, пока переносится за кадром. */
export const catOpacity = (progress: number): number => {
  'worklet';

  return 1 - isWithin(progress, HIDDEN);
};

const badgeValue = (progress: number, values: readonly number[]): number => {
  'worklet';

  for (let i = 0; i < BADGE_STOPS.length - 1; i++) {
    const from = BADGE_STOPS[i] ?? 0;
    const to = BADGE_STOPS[i + 1] ?? 1;

    if (progress <= to) {
      const a = values[i] ?? 0;
      const b = values[i + 1] ?? 0;

      return a + (b - a) * easeInOut(to > from ? (progress - from) / (to - from) : 1);
    }
  }

  return values[values.length - 1] ?? 0;
};

export type BadgePose = { opacity: number; scale: number };

export const badgePose = (progress: number): BadgePose => {
  'worklet';

  return {
    opacity: badgeValue(progress, BADGE_OPACITY),
    scale: badgeValue(progress, BADGE_SCALE),
  };
};
