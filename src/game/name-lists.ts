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

const isTeamNameLists = (value: unknown): value is TeamNameLists => {
  if (typeof value !== 'object' || value === null) return false;

  const lists = value as Record<string, unknown>;

  return isNameList(lists.adjectives) && isNameList(lists.nouns);
};

/** §4 п.1: два барабана — прилагательные и существительные. */
export const TEAM_NAME_LISTS: TeamNameLists = ((): TeamNameLists => {
  if (!isTeamNameLists(teamNames))
    throw new Error('Список названий команд повреждён: team-names.json');

  return teamNames;
})();

/** §4 п.2: имена игроков по умолчанию. */
export const PLAYER_NAMES: readonly string[] = requireNameList(playerNames, 'player-names.json');
