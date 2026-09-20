/**
 * Реестр наборов слов (§14): наборы — данные игры, JSON в бандле
 * (`assets/word-packs/`), а не тексты интерфейса (`src/i18n/locales/`).
 *
 * JSON типами не проверяется, поэтому форма набора проверяется в рантайме
 * один раз при загрузке модуля: опечатка в сложности («SIMPL») иначе всплыла
 * бы посреди партии выдачей пустого слова. Наборы бандла маленькие, проверка
 * занимает микросекунды.
 *
 * Проверено одноразовым скриптом 2026-09-20 (13 утверждений, все прошли):
 * «Классика» 20/20/20 в обоих языках, «Фильмы» 5/7/4; состав идентификаторов
 * ru = en (`classic`, `movies`); названия и слова свои у каждого языка
 * («Классика»/Classic, «дом»/house); ключ хранилища разводит языки
 * (`used-words:classic:ru` против `:en`); §14.1 — 200 выдач «Микса» без
 * покупки не дали ни одного сложного слова; WORDS-04 — исчерпанный набор
 * возвращает `isAvailable: false`, а не пустую строку.
 */

import classicEn from '@/assets/word-packs/classic.en.json';
import classicRu from '@/assets/word-packs/classic.ru.json';
import moviesEn from '@/assets/word-packs/movies.en.json';
import moviesRu from '@/assets/word-packs/movies.ru.json';

import type { PackLanguage, PackWord, WordDifficulty, WordPack } from './types';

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

/** Идентификатор стартового набора; он же ключ хранилища использованных слов. */
export const CLASSIC_PACK_ID = 'classic';

/**
 * Наборы по языкам. Один и тот же `id` в разных языках — это **разные слова**
 * под общим именем: «Классика» и Classic не переводы друг друга построчно, а
 * два списка одной темы. Отсюда и хранилище использованных слов разводится по
 * языку — иначе сыгранный «дом» гасил бы ещё и house.
 *
 * ⚠ Наборы сейчас рабочего объёма (20 слов на сложность), «Фильмы» — вовсе
 * заглушка для проверки замков §14.1. Настоящие списки собираются перед
 * выпуском.
 */
const PACKS_BY_LANGUAGE: Readonly<Record<PackLanguage, readonly WordPack[]>> = {
  ru: [requirePack(classicRu, 'classic.ru.json'), requirePack(moviesRu, 'movies.ru.json')],
  en: [requirePack(classicEn, 'classic.en.json'), requirePack(moviesEn, 'movies.en.json')],
};

/**
 * Состав наборов обязан совпадать между языками: `id` набора попадает в
 * настройки и в снимок партии, и язык, где набора нет, оставил бы игру без
 * слов после переключения языка.
 */
((): void => {
  const reference = PACKS_BY_LANGUAGE.ru.map((pack) => pack.id).join();

  for (const [language, packs] of Object.entries(PACKS_BY_LANGUAGE)) {
    if (packs.map((pack) => pack.id).join() !== reference)
      throw new Error(`Наборы языка ${language} разошлись с ru`);

    for (const pack of packs) {
      if (pack.language !== language)
        throw new Error(`Набор ${pack.id}: язык в файле не совпадает с ${language}`);
    }
  }
})();

/** §4 п.3: наборы, доступные в текущем языке — из них выбирают тематику. */
export const wordPacksFor = (language: PackLanguage): readonly WordPack[] =>
  PACKS_BY_LANGUAGE[language];

export const wordPackById = (id: string, language: PackLanguage): WordPack | null =>
  wordPacksFor(language).find((pack) => pack.id === id) ?? null;
