/**
 * Что закрыто до покупки (§14.1).
 *
 * Покупка одна на всё (`unlockAll`), поэтому здесь не цены и не витрина, а
 * простой список: какие сложности и какие наборы слов доступны без неё.
 * Сам факт покупки живёт в настройках и приходит сюда аргументом — модуль
 * остаётся чистым.
 *
 * Проверено одноразовым скриптом: без покупки закрыты «Сложные» и набор
 * «Фильмы», после покупки открыты; микс без покупки — только SIMPLE+MEDIUM,
 * и 200 бросков на «Классике» не выдали ни одного сложного слова.
 */

import type { WordDifficulty } from './types';

/** §14.1: «Сложные» — часть дополнения; «Простые» и «Средние» есть у всех. */
export const FREE_DIFFICULTIES: readonly WordDifficulty[] = ['SIMPLE', 'MEDIUM'];
export const ALL_DIFFICULTIES: readonly WordDifficulty[] = ['SIMPLE', 'MEDIUM', 'HARD'];

/** §14.1: тематические наборы открываются той же покупкой. */
export const FREE_PACK_IDS: readonly string[] = ['classic'];

export const isDifficultyLocked = (difficulty: WordDifficulty, isUnlocked: boolean): boolean =>
  !isUnlocked && !FREE_DIFFICULTIES.includes(difficulty);

export const isPackLocked = (packId: string, isUnlocked: boolean): boolean =>
  !isUnlocked && !FREE_PACK_IDS.includes(packId);

/**
 * Сложности, из которых берутся слова. Выбран «микс» (null) — это все
 * доступные: без покупки в него не попадают сложные слова, иначе закрытая
 * категория протекала бы в игру через микс.
 */
export const allowedDifficulties = (
  difficulty: WordDifficulty | null,
  isUnlocked: boolean,
): readonly WordDifficulty[] =>
  difficulty === null ? (isUnlocked ? ALL_DIFFICULTIES : FREE_DIFFICULTIES) : [difficulty];
