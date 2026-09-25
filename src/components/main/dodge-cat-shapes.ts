import { CAT_COLORS, SVG_COLORS } from '@/components/ui/svg-colors';
import type { SvgShape } from '@/components/ui/svg-shape';

/**
 * Морды кота для заставки главного экрана (6.24): испуг и взгляды по
 * сторонам. Среди эмоций кота 2.0 их нет — они живут только в заставке,
 * поэтому и лежат рядом с ней. Морда «идёт» — это `calm` кота 2.0 (генератор
 * это проверяет).
 *
 * Файл собран скриптом из превью-артефакта «Звери для названий команд»
 * (блок «Заставка на главный экран — версия 2»), а не набран руками, и сверен
 * обратным ходом — фигура в фигуру. Холст тот же, что у кота 2.0.
 */
export type DodgeCatFace = 'startled' | 'lookLeft' | 'lookRight';

export const DODGE_CAT_FACES: Record<DodgeCatFace, readonly SvgShape[]> = {
  // испуг: рот «о», глаза открыты — проскочил впритирку
  startled: [
    { kind: 'path', d: 'M15 28 L12 8 L28 19 Z', fill: SVG_COLORS.card },
    { kind: 'path', d: 'M49 28 L52 8 L36 19 Z', fill: SVG_COLORS.card },
    { kind: 'path', d: 'M17 23 L15.6 13.5 L23.5 19.3 Z', fill: CAT_COLORS.blush, stroke: 'none' },
    { kind: 'path', d: 'M47 23 L48.4 13.5 L40.5 19.3 Z', fill: CAT_COLORS.blush, stroke: 'none' },
    { kind: 'circle', cx: 32, cy: 37, r: 18, fill: SVG_COLORS.card },
    { kind: 'circle', cx: 25.5, cy: 35, r: 2.4, fill: SVG_COLORS.ink },
    { kind: 'circle', cx: 26.3, cy: 34.2, r: 0.8, fill: SVG_COLORS.card, stroke: 'none' },
    { kind: 'circle', cx: 40.5, cy: 35, r: 2.4, fill: SVG_COLORS.ink },
    { kind: 'circle', cx: 41.3, cy: 34.2, r: 0.8, fill: SVG_COLORS.card, stroke: 'none' },
    {
      kind: 'ellipse',
      cx: 34,
      cy: 39.8,
      rx: 1.8,
      ry: 1.2,
      fill: CAT_COLORS.nose,
      strokeWidth: 1.5,
    },
    { kind: 'ellipse', cx: 34, cy: 45, rx: 2, ry: 2.4, fill: SVG_COLORS.ink },
    { kind: 'path', d: 'M9 38 L19.5 40 M55 38 L44.5 40' },
  ],
  // взгляд влево на вершине пути
  lookLeft: [
    { kind: 'path', d: 'M15 28 L12 8 L28 19 Z', fill: SVG_COLORS.card },
    { kind: 'path', d: 'M49 28 L52 8 L36 19 Z', fill: SVG_COLORS.card },
    { kind: 'path', d: 'M17 23 L15.6 13.5 L23.5 19.3 Z', fill: CAT_COLORS.blush, stroke: 'none' },
    { kind: 'path', d: 'M47 23 L48.4 13.5 L40.5 19.3 Z', fill: CAT_COLORS.blush, stroke: 'none' },
    { kind: 'circle', cx: 32, cy: 37, r: 18, fill: SVG_COLORS.card },
    { kind: 'circle', cx: 22.7, cy: 35, r: 2.4, fill: SVG_COLORS.ink },
    { kind: 'circle', cx: 23.5, cy: 34.2, r: 0.8, fill: SVG_COLORS.card, stroke: 'none' },
    { kind: 'circle', cx: 37.7, cy: 35, r: 2.4, fill: SVG_COLORS.ink },
    { kind: 'circle', cx: 38.5, cy: 34.2, r: 0.8, fill: SVG_COLORS.card, stroke: 'none' },
    {
      kind: 'ellipse',
      cx: 31.6,
      cy: 39.8,
      rx: 1.8,
      ry: 1.2,
      fill: CAT_COLORS.nose,
      strokeWidth: 1.5,
    },
    { kind: 'path', d: 'M28.6 43.5 q3 2.2 6 0' },
    { kind: 'path', d: 'M9 38 L19.5 40 M55 38 L44.5 40' },
  ],
  // взгляд вправо на вершине пути
  lookRight: [
    { kind: 'path', d: 'M15 28 L12 8 L28 19 Z', fill: SVG_COLORS.card },
    { kind: 'path', d: 'M49 28 L52 8 L36 19 Z', fill: SVG_COLORS.card },
    { kind: 'path', d: 'M17 23 L15.6 13.5 L23.5 19.3 Z', fill: CAT_COLORS.blush, stroke: 'none' },
    { kind: 'path', d: 'M47 23 L48.4 13.5 L40.5 19.3 Z', fill: CAT_COLORS.blush, stroke: 'none' },
    { kind: 'circle', cx: 32, cy: 37, r: 18, fill: SVG_COLORS.card },
    { kind: 'circle', cx: 28.3, cy: 35, r: 2.4, fill: SVG_COLORS.ink },
    { kind: 'circle', cx: 29.1, cy: 34.2, r: 0.8, fill: SVG_COLORS.card, stroke: 'none' },
    { kind: 'circle', cx: 43.3, cy: 35, r: 2.4, fill: SVG_COLORS.ink },
    { kind: 'circle', cx: 44.1, cy: 34.2, r: 0.8, fill: SVG_COLORS.card, stroke: 'none' },
    {
      kind: 'ellipse',
      cx: 34.4,
      cy: 39.8,
      rx: 1.8,
      ry: 1.2,
      fill: CAT_COLORS.nose,
      strokeWidth: 1.5,
    },
    { kind: 'path', d: 'M31.4 43.5 q3 2.2 6 0' },
    { kind: 'path', d: 'M9 38 L19.5 40 M55 38 L44.5 40' },
  ],
};
