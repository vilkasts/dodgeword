/**
 * Списки имён (§4): данные игры в `assets/`, не тексты интерфейса.
 *
 * Файл устроен так, каким он переедет в локаль: идентификатор — общий для всех
 * языков контракт, а формы слов, их регистр и **порядок** в шаблоне — свойство
 * языка.
 *
 * Машина проверяет только форму файла: что поля на месте и непусты. Что
 * «Дерзкие» действительно множественное число, а «Кит» — единственное,
 * проверить нечем — это забота автора списка.
 */

import teamNames from '@/assets/team-names.json';

import type { TeamNameLists } from './names';
import { adjectiveIds, nounIds } from './names';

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

/** §4 п.1: списки для барабанов и для сборки имён игроков. */
export const TEAM_NAME_LISTS: TeamNameLists = ((): TeamNameLists => {
  if (!isTeamNameLists(teamNames))
    throw new Error('Список названий команд повреждён: team-names.json');

  return teamNames;
})();

/** Порядок барабанов — порядок ключей в файле; индекс барабана ищется по id. */
export const TEAM_ADJECTIVE_IDS: readonly string[] = adjectiveIds(TEAM_NAME_LISTS);
export const TEAM_NOUN_IDS: readonly string[] = nounIds(TEAM_NAME_LISTS);

/** Тексты для барабанов — множественное число, порядок как в списке. */
export const TEAM_ADJECTIVE_TEXTS: readonly string[] = TEAM_ADJECTIVE_IDS.map(
  (id) => TEAM_NAME_LISTS.adjectives[id]?.plural ?? '',
);
export const TEAM_NOUN_TEXTS: readonly string[] = TEAM_NOUN_IDS.map(
  (id) => TEAM_NAME_LISTS.nouns[id]?.plural ?? '',
);
