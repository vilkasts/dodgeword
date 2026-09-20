/**
 * Подбор слов (§14): выдача из набора с фильтром использованных.
 *
 * Использованные слова приходят множеством — их хранит storage/used-words
 * (§14: помнятся по наборам, переживают партии и вечера). Сравнение идёт
 * по нормализованному виду, иначе «Море» и «море» разойдутся и слово
 * выпадет второй раз.
 */

import { normalizeWord } from './traps';
import type { PackWord, WordDifficulty, WordPack } from './types';

export type WordPick =
  { isAvailable: true; word: string } | { isAvailable: false; reason: 'PACK_EXHAUSTED' };

const EXHAUSTED: WordPick = { isAvailable: false, reason: 'PACK_EXHAUSTED' };

/** §14: слова набора, которые ещё не показывали; блицу нужны только простые (§11). */
export const availableWords = (
  pack: WordPack,
  usedWords: ReadonlySet<string>,
  difficulties?: readonly WordDifficulty[],
): readonly PackWord[] =>
  pack.words.filter(
    (word) =>
      !usedWords.has(normalizeWord(word.text)) &&
      (difficulties === undefined || difficulties.includes(word.difficulty)),
  );

/** §14, WORDS-04: в наборе не осталось неиспользованных слов. */
export const isPackExhausted = (pack: WordPack, usedWords: ReadonlySet<string>): boolean =>
  availableWords(pack, usedWords).length === 0;

export type PickWordInput = {
  pack: WordPack;
  usedWords: ReadonlySet<string>;
  random: () => number;
  /** undefined — любые слова набора; список — только эти сложности (§14.1). */
  difficulties?: readonly WordDifficulty[];
};

/**
 * §14, WORDS-01: случайное неиспользованное слово набора.
 *
 * Проверено одноразовым скриптом на наборе «Классика» (SETUP-03, §4 п.3):
 * с фильтром сложности выдаётся слово ровно этой сложности; без фильтра пул
 * шире и тот же бросок даёт другое слово; когда все слова одной сложности
 * использованы, она исчерпана (WORDS-04), а остальные ещё доступны.
 */
export const pickWord = ({ pack, usedWords, random, difficulties }: PickWordInput): WordPick => {
  const available = availableWords(pack, usedWords, difficulties);
  const word = available[Math.floor(random() * available.length)];

  if (word === undefined) return EXHAUSTED;

  return { isAvailable: true, word: word.text };
};

/** §11: блиц играется только простыми словами. */
export const pickBlitzWord = (input: Omit<PickWordInput, 'difficulties'>): WordPick =>
  pickWord({ ...input, difficulties: ['SIMPLE'] });

export type TurnWordInput = PickWordInput & {
  /** §10 п.4: слово, на котором команда провалилась; null — обычный ход. */
  revengeWord: string | null;
};

/**
 * Слово для хода. §12, WORDS-02: слово-реванш — единственный случай, когда
 * слово показывается повторно, поэтому фильтр использованных он обходит.
 */
export const pickTurnWord = ({ revengeWord, ...input }: TurnWordInput): WordPick => {
  if (revengeWord !== null) return { isAvailable: true, word: revengeWord };

  return pickWord(input);
};
