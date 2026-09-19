/**
 * Списки имён (§4): барабаны названий команд и имена игроков — данные игры
 * в `assets/`, не тексты интерфейса.
 *
 * §4: прилагательные и существительные — во множественном числе, чтобы не
 * согласовывать род («Бешеные Ежи», «Бешеные Совы»). Множественность списков
 * машина проверить не может — это забота автора списков; проверяется форма
 * файла, как и у наборов слов.
 */

import playerNames from '@/assets/player-names.json';
import teamNames from '@/assets/team-names.json';

import type { TeamNameLists } from './names';

const isNameList = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((item) => typeof item === 'string' && item.length > 0);

const requireNameList = (value: unknown, source: string): readonly string[] => {
  if (!isNameList(value)) throw new Error(`Список имён повреждён: ${source}`);

  return value;
};

/** Существительное несёт английский `id` (по нему ищется зверь) и русский текст. */
const isNoun = (value: unknown): boolean => {
  if (typeof value !== 'object' || value === null) return false;

  const noun = value as Record<string, unknown>;

  return (
    typeof noun.id === 'string' &&
    noun.id.length > 0 &&
    typeof noun.text === 'string' &&
    noun.text.length > 0
  );
};

const isTeamNameLists = (value: unknown): value is TeamNameLists => {
  if (typeof value !== 'object' || value === null) return false;

  const lists = value as Record<string, unknown>;

  return isNameList(lists.adjectives) && Array.isArray(lists.nouns) && lists.nouns.every(isNoun);
};

/** §4 п.1: два барабана — прилагательные и существительные. */
export const TEAM_NAME_LISTS: TeamNameLists = ((): TeamNameLists => {
  if (!isTeamNameLists(teamNames))
    throw new Error('Список названий команд повреждён: team-names.json');

  return teamNames;
})();

/** §4 п.1: тексты существительных для барабана — порядок как в списке. */
export const TEAM_NOUN_TEXTS: readonly string[] = TEAM_NAME_LISTS.nouns.map((noun) => noun.text);

/** §4 п.2: имена игроков по умолчанию. */
export const PLAYER_NAMES: readonly string[] = requireNameList(playerNames, 'player-names.json');
