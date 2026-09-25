import { CAT_COLORS, SVG_COLORS } from '@/components/ui/svg-colors';
import type { SvgShape } from '@/components/ui/svg-shape';

/**
 * Морда испуга для заставки главного экрана (6.24): круглые глаза, брови,
 * рот «о», капля пота. Среди эмоций кота 2.0 её нет — она живёт только в
 * заставке, поэтому и лежит рядом с ней.
 *
 * Файл собран скриптом из превью-артефакта «Звери для названий команд»
 * (блок «Заставка 2.0», `#ms-shock`), а не набран руками, и сверен обратным
 * ходом — фигура в фигуру. Холст тот же, что у кота 2.0 (`CAT_VIEW_BOX`).
 */
export const DODGE_CAT_STARTLED: readonly SvgShape[] = [
  { kind: 'path', d: 'M15 28 L12 8 L28 19 Z', fill: SVG_COLORS.card },
  { kind: 'path', d: 'M49 28 L52 8 L36 19 Z', fill: SVG_COLORS.card },
  { kind: 'path', d: 'M17 23 L15.6 13.5 L23.5 19.3 Z', fill: CAT_COLORS.blush, stroke: 'none' },
  { kind: 'path', d: 'M47 23 L48.4 13.5 L40.5 19.3 Z', fill: CAT_COLORS.blush, stroke: 'none' },
  { kind: 'circle', cx: 32, cy: 37, r: 18, fill: SVG_COLORS.card },
  { kind: 'circle', cx: 25, cy: 34.5, r: 4.2, fill: SVG_COLORS.card },
  { kind: 'circle', cx: 25.6, cy: 35, r: 1.9, fill: SVG_COLORS.ink, stroke: 'none' },
  { kind: 'circle', cx: 40, cy: 34.5, r: 4.2, fill: SVG_COLORS.card },
  { kind: 'circle', cx: 40.6, cy: 35, r: 1.9, fill: SVG_COLORS.ink, stroke: 'none' },
  { kind: 'path', d: 'M20 27.5 L27 26 M38 26 L45 27.5', strokeWidth: 2.2 },
  { kind: 'ellipse', cx: 33, cy: 39.8, rx: 1.8, ry: 1.2, fill: CAT_COLORS.nose, strokeWidth: 1.5 },
  { kind: 'ellipse', cx: 33, cy: 45.3, rx: 2.6, ry: 3.1, fill: SVG_COLORS.ink },
  { kind: 'path', d: 'M9 38 L19.5 40 M55 38 L44.5 40' },
  {
    kind: 'path',
    d: 'M48.5 21 C46 25.5 46 28.5 48.8 28.5 C51.5 28.5 51.5 25.5 48.5 21 Z',
    fill: CAT_COLORS.sky,
    strokeWidth: 2,
  },
];
