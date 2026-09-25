/**
 * Движение заставки главного экрана (6.24, LAUNCH-01) — чистые функции от
 * времени такта, все — worklet: их считает UI-поток на каждом кадре, в React
 * ничего не уходит (CLAUDE.md «Don't cross threads per frame»).
 *
 * Перенесено из превью-артефакта «Звери для названий команд», блок
 * «Заставка 2.0»: точки пути и места мин сняты там с видео, кривая —
 * Кэтмелла — Рома через эти точки. Отличие одно: все колебания (подскок,
 * дыхание мин, дрожь) взяты с целым числом периодов на такт, иначе на стыке
 * тактов они перескакивали бы.
 */

/** Сцена в своих координатах; на экран её подгоняет один `scale`. */
export const STAGE_WIDTH = 360;
export const STAGE_HEIGHT = 390;

/** Такт, секунды. */
export const LOOP_SEC = 7.75;
export const LOOP_MS = LOOP_SEC * 1000;

const FULL_TURN = Math.PI * 2;
/** Частота с целым числом периодов на такт — стык тактов без скачка. */
const loopFrequency = (periods: number): number => (FULL_TURN * periods) / LOOP_SEC;

const HOP_FREQUENCY = loopFrequency(12);
const JITTER_FREQUENCY = loopFrequency(86);
const BREATH_FREQUENCY = loopFrequency(3);
const SHAKE_FREQUENCY = loopFrequency(59);

/**
 * Путь — [секунда, x, y] в долях сцены. Шкала сквозная: с 4.45 (кот выходит
 * из-за левой грани) до 12.2 (ушёл за правую); секунды такта 0…4.45 — это
 * 7.75…12.2 шкалы. Испуг — около 7.75, в ложбине между «хвостом» и «мурлыкой».
 */
const PATH: readonly (readonly [number, number, number])[] = [
  [4.45, -0.16, 0.8],
  [4.8, -0.02, 0.77],
  [5.1, 0.11, 0.66],
  [6.0, 0.433, 0.4],
  [7.0, 0.467, 0.43],
  [7.4, 0.533, 0.54],
  [7.75, 0.567, 0.569],
  [8.25, 0.555, 0.575],
  [9.25, 0.65, 0.385],
  [11.35, 0.867, 0.26],
  [11.65, 1.02, 0.36],
  [12.0, 1.16, 0.4],
];
const PATH_START = 4.45;

/** Мины: центр в долях сцены, наклон. Порядок — как в `labels.mines`. */
export const MINES = [
  { x: 0.157, y: 0.385, tilt: -3 },
  { x: 0.473, y: 0.237, tilt: 2 },
  { x: 0.857, y: 0.492, tilt: -2 },
  { x: 0.307, y: 0.769, tilt: 3 },
  { x: 0.727, y: 0.723, tilt: -2 },
] as const;

type Point = { x: number; y: number };

const catmull = (p0: number, p1: number, p2: number, p3: number, u: number): number => {
  'worklet';
  const u2 = u * u;
  const u3 = u2 * u;

  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * u +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
  );
};

/** Плавный разгон и торможение на каждом отрезке: кот не катится, а шагает. */
const easeInOut = (u: number): number => {
  'worklet';

  return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
};

const smoothstep = (from: number, to: number, value: number): number => {
  'worklet';
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));

  return t * t * (3 - 2 * t);
};

/** Секунда такта → секунда сквозной шкалы пути. */
const pathSecond = (loopSec: number): number => {
  'worklet';
  const wrapped = ((loopSec % LOOP_SEC) + LOOP_SEC) % LOOP_SEC;

  return wrapped < PATH_START ? wrapped + LOOP_SEC : wrapped;
};

type PathNode = readonly [number, number, number];
/** Точка вне кадра справа — на случай пустого индекса (строгая типизация). */
const OFF_STAGE: PathNode = [PATH_START, 2, 0.5];

/** Узел пути с зажатым номером: у крайних отрезков соседей за краем нет. */
const nodeAt = (index: number): PathNode => {
  'worklet';

  return PATH[Math.min(Math.max(index, 0), PATH.length - 1)] ?? OFF_STAGE;
};

/** Где кот на шкале пути, в пикселях сцены. */
const pointAt = (second: number): Point => {
  'worklet';
  const first = nodeAt(0);

  if (second <= first[0]) return { x: first[1] * STAGE_WIDTH, y: first[2] * STAGE_HEIGHT };

  for (let i = 0; i < PATH.length - 1; i++) {
    const b = nodeAt(i);
    const c = nodeAt(i + 1);

    if (second <= c[0]) {
      const a = nodeAt(i - 1);
      const d = nodeAt(i + 2);
      const u = easeInOut((second - b[0]) / (c[0] - b[0]));

      return {
        x: catmull(a[1], b[1], c[1], d[1], u) * STAGE_WIDTH,
        y: catmull(a[2], b[2], c[2], d[2], u) * STAGE_HEIGHT,
      };
    }
  }

  const last = nodeAt(PATH.length - 1);

  return { x: last[1] * STAGE_WIDTH, y: last[2] * STAGE_HEIGHT };
};

/** Шаг для оценки скорости, секунды. */
const VELOCITY_STEP = 0.05;
/** Ниже этой скорости (px/с) кот стоит: не прыгает и не оставляет следов. */
const WALKING_SPEED = 8;

export type CatPose = {
  x: number;
  y: number;
  /** Смещение тела вверх в подскоке и отскок при испуге. */
  lift: number;
  tilt: number;
  /** Приседание: в момент касания земли кот чуть сплющен. */
  squash: number;
  /** 0 — идёт, 1 — испуган. */
  shock: number;
  /** Высота подскока 0…1 — сжимает тень. */
  hop: number;
  /** Толчок морды испуга в первые доли секунды. */
  startlePop: number;
};

/** Поза кота в секунду такта — всё, что нужно слоям кота и тени. */
export const catPose = (loopSec: number): CatPose => {
  'worklet';
  const second = pathSecond(loopSec);
  const here = pointAt(second);
  const ahead = pointAt(second + VELOCITY_STEP);
  const vx = ahead.x - here.x;
  const speed = Math.hypot(vx, ahead.y - here.y) / VELOCITY_STEP;
  const isWalking = speed > WALKING_SPEED;

  const shock = smoothstep(7.45, 7.7, second) * (1 - smoothstep(8.3, 8.6, second));
  const swing = Math.sin(loopSec * HOP_FREQUENCY);
  const hop = isWalking ? Math.abs(swing) : 0;
  const recoil = shock * -7;
  const isStartleStart = second >= 7.58 && second < 7.83;

  return {
    x: here.x + (shock > 0.5 ? Math.sin(loopSec * JITTER_FREQUENCY) * 1.6 * shock : 0),
    y: here.y + recoil * 0.4,
    lift: -hop * 5 + recoil,
    tilt: (swing * Math.min(7, speed / 10) + Math.max(-10, Math.min(10, vx / 3))) * (1 - shock),
    squash: hop < 0.15 && isWalking ? 1.06 : 1,
    shock,
    hop,
    startlePop: isStartleStart ? 1 + 0.14 * (1 - (second - 7.58) / 0.25) : 1,
  };
};

/** Следы: раз в столько секунд, гаснут за столько. */
export const PRINT_INTERVAL = 0.28;
const PRINT_LIFE = 1.4;
export const PRINT_COUNT = Math.ceil(PRINT_LIFE / PRINT_INTERVAL);
const PRINT_OPACITY = 0.3;
/** Следы — под лапами: ниже центра кота. */
const PRINT_BELOW = 34;
const PRINT_SIDE = 6;

export type PrintPose = { x: number; y: number; angle: number; opacity: number };

/**
 * След номер `slot` (0 — самый свежий). Не пул и не состояние: время каждого
 * следа выводится из времени такта, поэтому следы одинаковы на каждом круге
 * и их можно посчитать на UI-потоке без памяти.
 */
export const printPose = (loopSec: number, slot: number): PrintPose => {
  'worklet';
  const index = Math.floor(loopSec / PRINT_INTERVAL) - slot;
  const stampedAt = index * PRINT_INTERVAL;
  const age = loopSec - stampedAt;
  const second = pathSecond(stampedAt);
  const here = pointAt(second);
  const ahead = pointAt(second + VELOCITY_STEP);
  const vx = ahead.x - here.x;
  const vy = ahead.y - here.y;
  const speed = Math.hypot(vx, vy) / VELOCITY_STEP;
  const isVisible =
    here.x > 0 && here.x < STAGE_WIDTH && speed > WALKING_SPEED && age >= 0 && age < PRINT_LIFE;
  const side = index % 2 === 0 ? 1 : -1;
  const length = Math.hypot(vx, vy) || 1;

  return {
    x: here.x + (-vy / length) * PRINT_SIDE * side,
    y: here.y + PRINT_BELOW + (vx / length) * 3 * side,
    angle: (Math.atan2(vy, vx) * 180) / Math.PI + 90,
    opacity: isVisible ? PRINT_OPACITY * (1 - age / PRINT_LIFE) : 0,
  };
};

export type MinePose = { lift: number; tilt: number; scale: number };

/** Мина еле заметно дышит; к которой кот подошёл близко — вздрагивает. */
export const minePose = (
  loopSec: number,
  mine: { x: number; y: number; tilt: number; halfWidth: number; phase: number },
): MinePose => {
  'worklet';
  const cat = pointAt(pathSecond(loopSec));
  const cx = mine.x * STAGE_WIDTH;
  const cy = mine.y * STAGE_HEIGHT;
  const near = Math.max(
    0,
    1 - Math.hypot((cat.x - cx) / (mine.halfWidth + 40), (cat.y - cy) / (15 + 52)),
  );
  const breath = Math.sin(loopSec * BREATH_FREQUENCY + mine.phase);
  const shake = near > 0.05 ? Math.sin(loopSec * SHAKE_FREQUENCY + mine.phase) * 3.2 * near : 0;

  return { lift: breath * 1.5, tilt: mine.tilt + breath * 1.2 + shake, scale: 1 + near * 0.06 };
};

export type BadgePose = { opacity: number; scale: number; sparkScale: number };

/** «Было близко!»: пружинит с перелётом около 4.0 с такта и гаснет к 4.8. */
export const badgePose = (loopSec: number): BadgePose => {
  'worklet';
  const appear = smoothstep(3.95, 4.15, loopSec);
  const visible = appear * (1 - smoothstep(4.55, 4.8, loopSec));
  const settle = 1 + Math.sin((loopSec - 4.15) * 18) * 0.05 * Math.exp(-(loopSec - 4.15) * 8);
  const overshoot = appear < 1 ? appear * 1.18 : settle;

  return {
    opacity: visible,
    scale: visible > 0 ? Math.min(1.18, overshoot) : 0.6,
    sparkScale: 1 + smoothstep(4.0, 4.6, loopSec) * 0.18,
  };
};
