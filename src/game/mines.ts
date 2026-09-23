/**
 * Мины: нормализация и валидация ввода (§6 экран 1, MINE-04…07).
 *
 * Приложение не арбитр (§7): однокоренные слова и словоформы оно не ловит —
 * это решает судья. Здесь только механические проверки.
 *
 * Сверено со сценариями MINE (прогон 2026-09-19):
 *   MINE-04  «  ПлЯж » → «пляж»
 *   MINE-05  «Пляж» при уже введённом «пляж» → DUPLICATE
 *   MINE-06  «Море» при слове «море» → SAME_AS_TARGET
 *   MINE-07  «солёная вода» → MULTIPLE_WORDS; 30 символов ок, 31 → TOO_LONG;
 *            «я» → TOO_SHORT; «дом2», «!!!» → NOT_A_WORD (прогон 2026-09-21)
 *   MINE-03  пустые поля отбрасываются при сборке списка
 *   §7       «морской» при слове «море» принимается — однокоренность судит человек
 */

import { GameConfig } from './config';

/** Причина отказа; UI подбирает по ней текст ошибки через i18next. */
export type BombWordError =
  | 'EMPTY'
  | 'TOO_SHORT'
  | 'TOO_LONG'
  | 'NOT_A_WORD'
  | 'MULTIPLE_WORDS'
  | 'DUPLICATE'
  | 'SAME_AS_TARGET';

export type BombWordValidation =
  { isValid: true; bombWord: string } | { isValid: false; error: BombWordError };

/** §6: нижний регистр, пробелы по краям обрезаются (MINE-04). */
export const normalizeWord = (raw: string): string => raw.trim().toLowerCase();

/**
 * Слово целиком из букв — любых, не только латиницы и кириллицы: `\p{L}`
 * покрывает и греческий, и турецкий, и всё, куда игру однажды переведут.
 * Цифры, знаки препинания и эмодзи миной быть не могут: произнести их
 * нельзя, а значит, и подорваться на них не на чем.
 */
const LETTERS_ONLY = /^\p{L}+$/u;

export type BombWordInput = {
  raw: string;
  targetWord: string;
  /** Уже принятые мины этого хода — сравниваются после нормализации. */
  existingBombWords: readonly string[];
};

/**
 * §6: одно слово из букв, от minBombWordLength до maxBombWordLength символов,
 * не дубликат, не совпадает с загаданным словом.
 *
 * Порядок проверок не случаен: сперва то, что игрок видит сам (пусто, два
 * слова, длина), и только потом сравнения с чужими значениями — иначе на
 * «пляж пляж» он получил бы «уже есть» вместо «одно слово».
 */
export const validateBombWord = ({
  raw,
  targetWord,
  existingBombWords,
}: BombWordInput): BombWordValidation => {
  const bombWord = normalizeWord(raw);

  if (bombWord.length === 0) return { isValid: false, error: 'EMPTY' };

  // Пробел внутри — это уже два слова: «солёная вода» не принимается (MINE-07).
  if (/\s/.test(bombWord)) return { isValid: false, error: 'MULTIPLE_WORDS' };

  if (bombWord.length < GameConfig.minBombWordLength) {
    return { isValid: false, error: 'TOO_SHORT' };
  }

  if (bombWord.length > GameConfig.maxBombWordLength) {
    return { isValid: false, error: 'TOO_LONG' };
  }

  // Буквы и только буквы: «дом2», «!!!» и «:)» произнести нельзя.
  if (!LETTERS_ONLY.test(bombWord)) return { isValid: false, error: 'NOT_A_WORD' };

  if (bombWord === normalizeWord(targetWord)) {
    return { isValid: false, error: 'SAME_AS_TARGET' };
  }

  if (existingBombWords.some((existing) => normalizeWord(existing) === bombWord)) {
    return { isValid: false, error: 'DUPLICATE' };
  }

  return { isValid: true, bombWord };
};

/**
 * Собирает мины хода из полей ввода: пустые поля молча отбрасываются —
 * в HARDCORE по истечении таймера их может остаться сколько угодно (MINE-03),
 * и мин просто будет меньше нормы.
 *
 * Невалидные значения в поля не попадают (их отклоняет validateBombWord),
 * поэтому здесь остаётся только нормализация и отсев пустот.
 */
export const collectBombWords = (fields: readonly string[]): readonly string[] =>
  fields.map(normalizeWord).filter((bombWord) => bombWord.length > 0);
