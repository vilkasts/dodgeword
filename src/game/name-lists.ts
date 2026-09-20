/**
 * Списки имён (§4): данные игры в `assets/`, не тексты интерфейса.
 *
 * Файл устроен по правилу ARCHITECTURE §3.1: идентификатор — общий для всех
 * языков контракт, а формы слов, их регистр и **порядок** в шаблоне — свойство
 * языка. Отсюда верхний уровень файла — язык, и только под ним слова.
 *
 * Машина проверяет две вещи: форму файла (поля на месте и непусты) и
 * **совпадение идентификаторов между языками**. Второе важнее первого: по
 * `nounId` ищется иконка зверя, и язык, где зверь потерялся, показал бы
 * команду без картинки. Что «Дерзкие» действительно множественное число, а
 * «Кит» — единственное, проверить нечем: это забота автора списка.
 *
 * Проверено одноразовым скриптом 2026-09-20 (14 утверждений, все прошли):
 * состав и порядок идентификаторов ru = en (32 прилагательных, 32 зверя);
 * `nounIds` совпадают с ключами `ANIMAL_SHAPES`; SETUP-05 «Дерзкие Барсуки» /
 * «Bold Badgers» из одной пары id; SETUP-07 «Барсук 2» / «Badger 2»; SETUP-08
 * вписанное имя перекрывает обе сборки; SETUP-06 жребий при `random = 0.5`
 * даёт `peppy` + `jerboa` независимо от языка, занятое в выбор не попадает;
 * подписи барабанов идут в порядке идентификаторов, по 32 в каждом языке.
 */

import teamNames from '@/assets/team-names.json';

import type { TeamNameLists } from './names';
import { adjectiveIds, nounIds } from './names';
import type { PackLanguage } from './types';

const LANGUAGES: readonly PackLanguage[] = ['ru', 'en'];
/** Эталон идентификаторов: с ним сверяются остальные языки. */
const REFERENCE_LANGUAGE: PackLanguage = 'ru';

const isFilledString = (value: unknown): boolean => typeof value === 'string' && value.length > 0;

/** Существительное: множественное для названия, единственное для игрока. */
const isNoun = (value: unknown): boolean => {
  if (typeof value !== 'object' || value === null) return false;

  const noun = value as Record<string, unknown>;

  return isFilledString(noun.plural) && isFilledString(noun.singular);
};

/** Прилагательное живёт только во множественном числе (§4 п.1). */
const isAdjective = (value: unknown): boolean => {
  if (typeof value !== 'object' || value === null) return false;

  return isFilledString((value as Record<string, unknown>).plural);
};

const isRecordOf = (value: unknown, isItem: (item: unknown) => boolean): boolean => {
  if (typeof value !== 'object' || value === null) return false;

  const entries = Object.entries(value as Record<string, unknown>);

  return entries.length > 0 && entries.every(([key, item]) => key.length > 0 && isItem(item));
};

const isTeamNameLists = (value: unknown): value is TeamNameLists => {
  if (typeof value !== 'object' || value === null) return false;

  const lists = value as Record<string, unknown>;
  const templates = lists.templates as Record<string, unknown> | undefined;

  return (
    templates !== undefined &&
    isFilledString(templates.team) &&
    isFilledString(templates.player) &&
    isRecordOf(lists.adjectives, isAdjective) &&
    isRecordOf(lists.nouns, isNoun)
  );
};

const isSameIds = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && left.every((id, index) => id === right[index]);

/** Списки по языкам; кривой файл — ошибка сборки, а не игровая ситуация. */
const LISTS_BY_LANGUAGE: Readonly<Record<PackLanguage, TeamNameLists>> = ((): Readonly<
  Record<PackLanguage, TeamNameLists>
> => {
  const source = teamNames as Record<string, unknown>;
  const parsed = {} as Record<PackLanguage, TeamNameLists>;

  for (const language of LANGUAGES) {
    const lists = source[language];

    if (!isTeamNameLists(lists))
      throw new Error(`Список названий команд повреждён: team-names.json, язык ${language}`);

    parsed[language] = lists;
  }

  const reference = parsed[REFERENCE_LANGUAGE];

  for (const language of LANGUAGES) {
    // Порядок тоже сверяется, а не только состав: барабан ищет индекс по id, и
    // при разном порядке одна и та же команда прокручивалась бы по-разному.
    const sameAdjectives = isSameIds(adjectiveIds(reference), adjectiveIds(parsed[language]));
    const sameNouns = isSameIds(nounIds(reference), nounIds(parsed[language]));

    if (!sameAdjectives || !sameNouns)
      throw new Error(`Идентификаторы языка ${language} разошлись с ${REFERENCE_LANGUAGE}`);
  }

  return parsed;
})();

/** §4 п.1: списки для барабанов и для сборки имён игроков. */
export const teamNameLists = (language: PackLanguage): TeamNameLists => LISTS_BY_LANGUAGE[language];

/**
 * Идентификаторы общие для всех языков — сверено выше, поэтому берутся у
 * эталона. Порядок барабанов — порядок ключей в файле.
 */
export const TEAM_ADJECTIVE_IDS: readonly string[] = adjectiveIds(
  LISTS_BY_LANGUAGE[REFERENCE_LANGUAGE],
);
export const TEAM_NOUN_IDS: readonly string[] = nounIds(LISTS_BY_LANGUAGE[REFERENCE_LANGUAGE]);

/** Тексты для барабанов — множественное число выбранного языка, порядок как в списке. */
export const teamAdjectiveTexts = (language: PackLanguage): readonly string[] =>
  TEAM_ADJECTIVE_IDS.map((id) => teamNameLists(language).adjectives[id]?.plural ?? '');

export const teamNounTexts = (language: PackLanguage): readonly string[] =>
  TEAM_NOUN_IDS.map((id) => teamNameLists(language).nouns[id]?.plural ?? '');
