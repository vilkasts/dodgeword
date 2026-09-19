/**
 * Генераторы имён (§4): барабаны названий команд и случайные имена игроков.
 *
 * Списки приходят аргументами (данные игры — assets/team-names.json и
 * assets/player-names.json), случайность инъецируется (ARCHITECTURE §3).
 *
 * §4: прилагательные и существительные — во множественном числе, поэтому
 * согласовывать род не нужно: «Бешеные Ежи», «Бешеные Совы».
 */

import type { Player } from './types';

const NAME_SEPARATOR = ' ';
const FIRST_PLAYER_NUMBER = 1;

/**
 * Существительное барабана: английский `id` для кода (по нему подбирается
 * иконка зверя) и русский `text` для показа. Русские слова — данные игры,
 * идентификаторы — код, и смешивать их в одном значении не стоит.
 */
export type TeamNoun = {
  id: string;
  text: string;
};

export type TeamNameLists = {
  adjectives: readonly string[];
  nouns: readonly TeamNoun[];
};

const pick = <T>(items: readonly T[], random: () => number): T | undefined =>
  items[Math.floor(random() * items.length)];

/** §4: короткая форма для чипов и счёта — одно существительное («Киты»). */
export const shortTeamName = (fullName: string): string => {
  const parts = fullName.split(NAME_SEPARATOR);

  return parts[parts.length - 1] ?? fullName;
};

/** §4 п.1, SETUP-05: прилагательное + существительное, оба из списков. */
export const spinTeamName = (lists: TeamNameLists, random: () => number): string => {
  const adjective = pick(lists.adjectives, random) ?? '';
  const noun = pick(lists.nouns, random)?.text ?? '';

  return [adjective, noun].filter((part) => part.length > 0).join(NAME_SEPARATOR);
};

/**
 * §4 п.1, SETUP-06: названия двух команд не могут совпасть — при совпадении
 * барабаны крутятся заново.
 *
 * Перекрут гарантированно заканчивается: если выпало занятое название,
 * существительное берётся из списка без занятого, поэтому совпасть уже нечему.
 * Цикл «крутить, пока не совпадёт» здесь означал бы риск зависшего экрана.
 */
export const spinDistinctTeamName = (
  lists: TeamNameLists,
  random: () => number,
  takenName: string,
): string => {
  const candidate = spinTeamName(lists, random);

  if (candidate !== takenName) return candidate;

  const takenNoun = shortTeamName(takenName);
  const freeNouns = lists.nouns.filter((noun) => noun.text !== takenNoun);

  return spinTeamName({ adjectives: lists.adjectives, nouns: freeNouns }, random);
};

/**
 * §4 п.2: случайное имя, по возможности не повторяющее уже занятые в команде —
 * игрок опознаётся как «№2 · Ёжик», и два Ёжика ломают это обращение.
 */
export const randomPlayerName = (
  names: readonly string[],
  random: () => number,
  takenNames: readonly string[] = [],
): string => {
  const free = names.filter((name) => !takenNames.includes(name));
  const pool = free.length > 0 ? free : names;

  return pick(pool, random) ?? '';
};

/**
 * §4 п.2, SETUP-07: карточки игроков с постоянными номерами №1…№N
 * и случайными именами.
 */
export const createPlayers = (
  count: number,
  names: readonly string[],
  random: () => number,
): readonly Player[] => {
  const players: Player[] = [];

  for (let index = 0; index < count; index += 1) {
    players.push({
      number: FIRST_PLAYER_NUMBER + index,
      name: randomPlayerName(
        names,
        random,
        players.map((player) => player.name),
      ),
    });
  }

  return players;
};

/** §4 п.2, SETUP-07: кубик меняет только имя — номер игрока неизменен. */
export const rerollPlayerName = (
  players: readonly Player[],
  number: number,
  names: readonly string[],
  random: () => number,
): readonly Player[] => {
  const takenNames = players
    .filter((player) => player.number !== number)
    .map((player) => player.name);

  return players.map((player) =>
    player.number === number
      ? { ...player, name: randomPlayerName(names, random, takenNames) }
      : player,
  );
};

/** §4 п.2, SETUP-08: ручной ввод; пустое имя отклоняется, прежнее остаётся. */
export const renamePlayer = (
  players: readonly Player[],
  number: number,
  name: string,
): readonly Player[] => {
  const trimmed = name.trim();

  if (trimmed.length === 0) return players;

  return players.map((player) =>
    player.number === number ? { ...player, name: trimmed } : player,
  );
};

/**
 * Идентификатор зверя по названию команды: «Грозные Киты» → `whale`.
 * null — существительное не из списка (например, список пополнили, а связь
 * с ним ещё не добавили).
 */
export const teamNounId = (lists: TeamNameLists, fullName: string): string | null => {
  const noun = shortTeamName(fullName);

  return lists.nouns.find((item) => item.text === noun)?.id ?? null;
};
