import { StorageKeys } from './keys';
import { loadJson, removeJson, saveJson } from './json-store';

/**
 * Использованные слова набора (§14): помнятся независимо от партий и вечеров,
 * пока пользователь не сбросит набор в настройках. Формат — плоский массив
 * нормализованных слов: он никогда не потребует миграции, поэтому список
 * переживает любые обновления приложения.
 */

const USED_WORDS_VERSION = 1;

const isWordList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** Та же нормализация, что у ловушек (§6): нижний регистр, без крайних пробелов. */
const normalizeWord = (word: string): string => word.trim().toLowerCase();

export const getUsedWords = async (packId: string): Promise<ReadonlySet<string>> => {
  const words = await loadJson(StorageKeys.usedWords(packId), USED_WORDS_VERSION, isWordList);
  return new Set(words ?? []);
};

export const markWordsUsed = async (packId: string, words: readonly string[]): Promise<void> => {
  const used = new Set(await getUsedWords(packId));
  for (const word of words) {
    used.add(normalizeWord(word));
  }
  await saveJson(StorageKeys.usedWords(packId), USED_WORDS_VERSION, [...used]);
};

/** Сброс набора: вручную из настроек или по предложению, когда слова кончились (§14). */
export const resetUsedWords = async (packId: string): Promise<void> => {
  await removeJson(StorageKeys.usedWords(packId));
};
