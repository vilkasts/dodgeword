/**
 * Ловушки: нормализация и валидация ввода (§6 экран 1, TRAP-04…07).
 *
 * Приложение не арбитр (§7): однокоренные слова и словоформы оно не ловит —
 * это решает судья. Здесь только механические проверки.
 *
 * Сверено со сценариями TRAP (прогон 2026-09-19):
 *   TRAP-04  «  ПлЯж » → «пляж»
 *   TRAP-05  «Пляж» при уже введённом «пляж» → DUPLICATE
 *   TRAP-06  «Море» при слове «море» → SAME_AS_TARGET
 *   TRAP-07  «солёная вода» → MULTIPLE_WORDS; 30 символов ок, 31 → TOO_LONG
 *   TRAP-03  пустые поля отбрасываются при сборке списка
 *   §7       «морской» при слове «море» принимается — однокоренность судит человек
 */

import { GameConfig } from './config';

/** Причина отказа; UI подбирает по ней текст ошибки через i18next. */
export type BombWordError =
  'EMPTY' | 'TOO_LONG' | 'MULTIPLE_WORDS' | 'DUPLICATE' | 'SAME_AS_TARGET';

export type BombWordValidation =
  { isValid: true; bombWord: string } | { isValid: false; error: BombWordError };

/** §6: нижний регистр, пробелы по краям обрезаются (TRAP-04). */
export const normalizeBombWord = (raw: string): string => raw.trim().toLowerCase();

export type BombWordInput = {
  raw: string;
  targetWord: string;
  /** Уже принятые ловушки этого хода — сравниваются после нормализации. */
  existingBombWords: readonly string[];
};

/**
 * §6: одно слово, до maxBombWordLength символов, не дубликат,
 * не совпадает с загаданным словом.
 */
export const validateBombWord = ({
  raw,
  targetWord,
  existingBombWords,
}: BombWordInput): BombWordValidation => {
  const bombWord = normalizeBombWord(raw);

  if (bombWord.length === 0) return { isValid: false, error: 'EMPTY' };

  // Пробел внутри — это уже два слова: «солёная вода» не принимается (TRAP-07).
  if (/\s/.test(bombWord)) return { isValid: false, error: 'MULTIPLE_WORDS' };

  if (bombWord.length > GameConfig.maxBombWordLength) {
    return { isValid: false, error: 'TOO_LONG' };
  }

  if (bombWord === normalizeBombWord(targetWord)) {
    return { isValid: false, error: 'SAME_AS_TARGET' };
  }

  if (existingBombWords.some((existing) => normalizeBombWord(existing) === bombWord)) {
    return { isValid: false, error: 'DUPLICATE' };
  }

  return { isValid: true, bombWord };
};

/**
 * Собирает ловушки хода из полей ввода: пустые поля молча отбрасываются —
 * в HARDCORE по истечении таймера их может остаться сколько угодно (TRAP-03),
 * и ловушек просто будет меньше нормы.
 *
 * Невалидные значения в поля не попадают (их отклоняет validateBombWord),
 * поэтому здесь остаётся только нормализация и отсев пустот.
 */
export const collectBombWords = (fields: readonly string[]): readonly string[] =>
  fields.map(normalizeBombWord).filter((bombWord) => bombWord.length > 0);
