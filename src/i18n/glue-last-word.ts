const NO_BREAK_SPACE = ' ';

/**
 * Склеивает последнее слово с предыдущим неразрывным пробелом, чтобы перенос
 * строки не оставил его одного: «Объясняет Кит 1» переносится как «Объясняет /
 * Кит 1», а не «Объясняет Кит / 1». Только для показа: сохранённые и введённые
 * имена остаются с обычным пробелом (имя по умолчанию сравнивается с набранным —
 * 6.26.1).
 */
export const glueLastWord = (text: string): string => {
  const lastSpace = text.lastIndexOf(' ');

  if (lastSpace === -1) return text;

  return `${text.slice(0, lastSpace)}${NO_BREAK_SPACE}${text.slice(lastSpace + 1)}`;
};
