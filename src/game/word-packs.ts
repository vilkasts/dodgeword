/**
 * Реестр наборов слов (§14): наборы — данные игры, JSON в бандле
 * (`assets/word-packs/`), а не тексты интерфейса (`src/i18n/locales/`).
 *
 * JSON типами не проверяется, поэтому форма набора проверяется в рантайме
 * один раз при загрузке модуля: опечатка в сложности («SIMPL») иначе всплыла
 * бы посреди партии выдачей пустого слова. Наборы бандла маленькие, проверка
 * занимает микросекунды.
 */

import classicPack from '@/assets/word-packs/classic.json';
import moviesPack from '@/assets/word-packs/movies.json';

import type { PackWord, WordDifficulty, WordPack } from './types';

const DIFFICULTIES: readonly WordDifficulty[] = ['SIMPLE', 'MEDIUM', 'HARD'];
const LANGUAGES: readonly WordPack['language'][] = ['ru', 'en'];

const isPackWord = (value: unknown): value is PackWord => {
  if (typeof value !== 'object' || value === null) return false;

  const word = value as Record<string, unknown>;

  return (
    typeof word.text === 'string' &&
    word.text.length > 0 &&
    DIFFICULTIES.includes(word.difficulty as WordDifficulty)
  );
};

const isWordPack = (value: unknown): value is WordPack => {
  if (typeof value !== 'object' || value === null) return false;

  const pack = value as Record<string, unknown>;

  return (
    typeof pack.id === 'string' &&
    typeof pack.name === 'string' &&
    LANGUAGES.includes(pack.language as WordPack['language']) &&
    Array.isArray(pack.words) &&
    pack.words.every(isPackWord)
  );
};

/** Набор из бандла; кривой набор — ошибка сборки, а не игровая ситуация. */
const requirePack = (value: unknown, source: string): WordPack => {
  if (!isWordPack(value)) throw new Error(`Набор слов повреждён: ${source}`);

  return value;
};

/** Стартовый набор «Классика» (ru). */
export const CLASSIC_PACK = requirePack(classicPack, 'classic.json');

/** ⚠ Заглушка: тематический набор для проверки платного контента (§14.1) —
 * слов в нём мало, настоящий список ещё предстоит собрать. */
export const MOVIES_PACK = requirePack(moviesPack, 'movies.json');

export const WORD_PACKS: readonly WordPack[] = [CLASSIC_PACK, MOVIES_PACK];

export const wordPackById = (id: string): WordPack | null =>
  WORD_PACKS.find((pack) => pack.id === id) ?? null;
