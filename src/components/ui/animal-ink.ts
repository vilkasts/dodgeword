/**
 * Вертикальный центр чернил каждого зверя в единицах viewBox (`ANIMAL_VIEW_BOX_SIZE` = 64).
 *
 * ФАЙЛ СГЕНЕРИРОВАН, а не набран руками — как и `animal-shapes.ts`, из которого
 * он получен: SVG каждого зверя собран из тех же фигур, браузер измерил рамку
 * чернил (`getBBox` плюс полтолщины обводки), центр = (верх + низ) / 2.
 * Перерисовали зверя в превью и пересобрали `animal-shapes.ts` — пересоберите
 * и этот файл, иначе зверь в ряду «зверь — мечи — зверь» съедет (CLAUDE.md).
 *
 * Зачем: рисунки лежат в квадрате неравно — у лисы с ушами центр на 29, у
 * лемура на 36. Рядом, в одну строку, коробки выравниваются, а звери нет:
 * на 96 точках это 10 с лишним точек разницы (вход в финал, 2026-09-25).
 */
export const ANIMAL_INK_CENTER_Y: Readonly<Record<string, number>> = {
  whale: 29.3,
  hedgehog: 34.1,
  owl: 34.3,
  badger: 32.8,
  otter: 39.4,
  beaver: 35.4,
  fox: 29,
  wolf: 28.5,
  raccoon: 30,
  ferret: 38.8,
  seal: 34.5,
  walrus: 36,
  penguin: 33.4,
  pelican: 33.3,
  octopus: 38.7,
  crab: 33.3,
  jerboa: 32.3,
  marmot: 35.2,
  sloth: 32.6,
  armadillo: 39,
  llama: 32,
  alpaca: 31.5,
  capybara: 30,
  mongoose: 34.2,
  lemur: 36,
  panda: 36,
  koala: 38.5,
  porcupine: 33,
  platypus: 39.8,
  rhino: 39.5,
  hippo: 34,
  lynx: 28,
};
