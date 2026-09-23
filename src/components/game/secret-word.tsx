import type { FC } from 'react';
import { Text } from 'react-native';

type SecretWordSize = 'lg' | 'md';

type SecretWordProps = {
  word: string;
  /** lg — слово одно на карточке (мины, объясняющий); md — под ярлыком у судьи. */
  size?: SecretWordSize;
  testID?: string;
};

// Полные имена классов, а не сборка из кусков: Tailwind ищет классы строками.
const sizeClass: Record<SecretWordSize, string> = {
  lg: 'text-display-lg',
  md: 'text-display-md',
};

/**
 * Ниже этой доли кегля слово уже не сжимается. Самое длинное в паках —
 * «ответственность» (15 букв) — укладывается примерно в 0.6; запас на
 * будущие паки, но не до нечитаемого.
 */
const MIN_FONT_SCALE = 0.45;

/**
 * Загаданное слово на карточке «секретно!» (§6). Одна строка шириной с плёнку:
 * длинное слово уменьшает кегль ровно настолько, чтобы влезть, короткое
 * остаётся крупным. Замер, а не таблица «длина → кегль»: буквы Comfortaa
 * разной ширины, и таблица либо жала бы зря, либо всё равно резала бы.
 */
export const SecretWord: FC<SecretWordProps> = ({ word, size = 'lg', testID }) => (
  <Text
    adjustsFontSizeToFit
    className={`w-9/10 self-center text-center font-display text-ink ${sizeClass[size]}`}
    minimumFontScale={MIN_FONT_SCALE}
    numberOfLines={1}
    testID={testID}
  >
    {word}
  </Text>
);
