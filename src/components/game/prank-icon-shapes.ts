import { SVG_COLORS } from '@/components/ui/svg-colors';
import type { PrankId } from '@/game';

/**
 * Значки пакостей (§9 «Вид карты»): по одному на каждую карту каталога.
 * Рисунки — с борда `PrankIcons` канваса: поле 48×48, обводка `ink` 2.5,
 * скруглённые концы, без заливки; `tomato-deep` — только на запрете.
 *
 * Файл собран скриптом из борда, а не набран руками — по той же причине, что
 * `animal-shapes.ts`: путь вида `M26 8 H38 a2 2…` при переносе глазами обрастает
 * опечатками, которые видно только на устройстве. Сначала правится борд, потом
 * файл собирается заново. Тип ключа — `PrankId`: новая карта без значка не
 * соберётся.
 */

export const PRANK_ICON_VIEW_BOX = 48;

/** Одна фигура значка; цвет задан только там, где он отличается от `ink`. */
export type PrankIconShape =
  | { kind: 'path'; d: string; stroke?: string; fill?: string }
  | { kind: 'circle'; cx: number; cy: number; r: number; stroke?: string; fill?: string }
  | {
      kind: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      rx: number;
      stroke?: string;
      fill?: string;
    };

export const PRANK_ICON_SHAPES: { [Id in PrankId]: readonly PrankIconShape[] } = {
  NO_HANDS: [
    { kind: 'circle', cx: 24, cy: 11, r: 5 },
    { kind: 'path', d: 'M24 16 V31' },
    { kind: 'path', d: 'M24 31 L17 42' },
    { kind: 'path', d: 'M24 31 L31 42' },
    { kind: 'path', d: 'M24 20 C16 22, 16 28, 22 30' },
    { kind: 'path', d: 'M24 20 C32 22, 32 28, 26 30' },
  ],
  ONE_LEG: [
    { kind: 'circle', cx: 24, cy: 10, r: 5 },
    { kind: 'path', d: 'M24 15 v12' },
    { kind: 'path', d: 'M24 20 L14 26' },
    { kind: 'path', d: 'M24 20 L34 26' },
    { kind: 'path', d: 'M24 27 L24 40' },
    { kind: 'path', d: 'M24 30 L32 34 L30 26' },
  ],
  WHISPER: [
    { kind: 'circle', cx: 19, cy: 20, r: 9 },
    { kind: 'path', d: 'M15 24 q4 3 8 0' },
    { kind: 'path', d: 'M29 16 C34 18, 34 26, 29 28' },
    { kind: 'path', d: 'M37 19 q3 5 0 10' },
  ],
  BACK_TURNED: [
    { kind: 'circle', cx: 24, cy: 14, r: 6 },
    { kind: 'path', d: 'M11 41 C11 28, 37 28, 37 41' },
    { kind: 'path', d: 'M24 28 V41' },
  ],
  FORBIDDEN_LETTER: [
    { kind: 'rect', x: 13, y: 13, width: 22, height: 22, rx: 5 },
    { kind: 'path', d: 'M19 29 V19 L29 29 V19' },
    { kind: 'path', d: 'M10 38 L38 10', stroke: SVG_COLORS['tomato-deep'] },
  ],
  NOUNS_ONLY: [
    { kind: 'path', d: 'M26 8 H38 a2 2 0 0 1 2 2 V22 L22 40 L8 26 Z' },
    { kind: 'circle', cx: 33, cy: 15, r: 2.5 },
  ],
  THREE_WORDS: [
    { kind: 'path', d: 'M11 15 H37' },
    { kind: 'path', d: 'M11 24 H31' },
    { kind: 'path', d: 'M11 33 H25' },
  ],
  IN_QUESTIONS: [
    {
      kind: 'path',
      d: 'M9 13 a4 4 0 0 1 4-4 H35 a4 4 0 0 1 4 4 V27 a4 4 0 0 1 -4 4 H21 L13 39 V31 a4 4 0 0 1 -4-4 Z',
    },
    { kind: 'path', d: 'M20 17 q0-4 4-4 t4 4 q0 3-4 4.5 V23' },
    { kind: 'circle', cx: 24, cy: 27, r: 1.4, fill: SVG_COLORS['ink'] },
  ],
  ONE_WORD_HINTS: [
    { kind: 'path', d: 'M14 24 H34' },
    { kind: 'path', d: 'M14 18 V30' },
    { kind: 'path', d: 'M34 18 V30' },
  ],
  SILENT_START: [
    { kind: 'path', d: 'M11 26 q13 -11 26 0 q-13 11 -26 0' },
    { kind: 'path', d: 'M9 26 H39', stroke: SVG_COLORS['tomato-deep'] },
    { kind: 'circle', cx: 36, cy: 13, r: 5 },
    { kind: 'path', d: 'M36 10 V13 L38 15' },
  ],
  TWO_LETTERS: [
    { kind: 'rect', x: 7, y: 15, width: 18, height: 18, rx: 5 },
    { kind: 'rect', x: 26, y: 15, width: 15, height: 18, rx: 5 },
    { kind: 'path', d: 'M12 29 V19 L20 29 V19' },
    { kind: 'path', d: 'M30 29 V19 H37' },
    { kind: 'path', d: 'M30 24 H35' },
    { kind: 'path', d: 'M6 39 L42 9', stroke: SVG_COLORS['tomato-deep'] },
  ],
  // Правила 1.27: нарисованы в стиле борда до переноса на канвас (план 6.19.4).
  // «Ответ: …» — облачко реплики с двоеточием и строкой ответа.
  ANSWER_CALL: [
    { kind: 'rect', x: 7, y: 9, width: 34, height: 23, rx: 8 },
    { kind: 'path', d: 'M15 32 L12 40 L22 32' },
    { kind: 'circle', cx: 15, cy: 17, r: 1.2, fill: SVG_COLORS.ink },
    { kind: 'circle', cx: 15, cy: 24, r: 1.2, fill: SVG_COLORS.ink },
    { kind: 'path', d: 'M21 20.5 H34' },
  ],
  // Пять засечек-попыток, две последние перечёркнуты: осталось три.
  THREE_GUESSES: [
    { kind: 'path', d: 'M9 13 V35' },
    { kind: 'path', d: 'M16 13 V35' },
    { kind: 'path', d: 'M23 13 V35' },
    { kind: 'path', d: 'M31 13 V35' },
    { kind: 'path', d: 'M38 13 V35' },
    { kind: 'path', d: 'M27 31 L42 17', stroke: SVG_COLORS['tomato-deep'] },
  ],
};
