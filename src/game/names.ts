/**
 * Имена (§4): название команды и имена её игроков.
 *
 * Игра хранит **идентификаторы**, а не готовые строки: команда — это пара
 * `adjectiveId` + `nounId`, игрок — только номер (плюс вписанное вручную имя).
 * Строка собирается на показ, поэтому смена названия команды переименовывает
 * и игроков: «Отважные Киты» с «Китом 1» становятся «Зрелыми Утками» с
 * «Уткой 1», и нигде не остаётся устаревшего текста.
 *
 * Род нигде не нужен: прилагательное встречается только во множественном
 * числе, в названии команды (§4 п.1), а имя игрока — существительное плюс
 * номер. Это та самая причина, по которой барабаны держат множественное
 * число: согласовывать нечего, морфологии нет.
 *
 * Формы слов и **порядок** приходят из данных (`assets/team-names.json`,
 * позже — из локали): шаблон `{{noun}} {{number}}` в другом языке может
 * выглядеть иначе, и это правка файла, а не кода.
 *
 * Проверено одноразовым скриптом (SETUP-05/06/07): «Дерзкие» + «Барсуки» →
 * «Дерзкие Барсуки»; игроки той же команды → «Барсук 1», «Барсук 2»; смена
 * зверя переименовывает всех разом; вписанное имя перекрывает сборку.
 * Перестановка (SETUP-12): «Бобр 1, Бобр 2, Игорь, Бобр 4» — Игорь наверх →
 * «Игорь, Бобр 2, Бобр 3, Бобр 4», номера снова 1…4, вписанное имя едет с ним.
 */

import type { Player } from './types';
import { moveItem } from './list-order';

const FIRST_PLAYER_NUMBER = 1;
const ADJECTIVE_TOKEN = '{{adjective}}';
const NOUN_TOKEN = '{{noun}}';
const NUMBER_TOKEN = '{{number}}';

/**
 * Зверь команды. `id` общий для всех языков (по нему же ищется иконка),
 * формы — свойство конкретного языка. Регистр слов — тоже: «Кит 1» пишется с
 * большой буквы средствами данных, а не `toUpperCase` в коде.
 */
export type TeamNoun = {
  /** Множественное число для названия команды: «Киты». */
  plural: string;
  /** Единственное число для имени игрока: «Кит». */
  singular: string;
};

/** Прилагательное нужно только команде, а значит только во множественном. */
export type TeamAdjective = {
  plural: string;
};

/** Шаблоны сборки: порядок слов в языке — данные, а не код. */
export type NameTemplates = {
  team: string;
  player: string;
};

export type TeamNameLists = {
  templates: NameTemplates;
  adjectives: Readonly<Record<string, TeamAdjective>>;
  nouns: Readonly<Record<string, TeamNoun>>;
};

/** Кто есть кто: команда — прилагательное плюс зверь (§4 п.1). */
export type TeamIdentity = {
  adjectiveId: string;
  nounId: string;
};

const pick = <T>(items: readonly T[], random: () => number): T | undefined =>
  items[Math.floor(random() * items.length)];

export const adjectiveIds = (lists: TeamNameLists): readonly string[] =>
  Object.keys(lists.adjectives);

export const nounIds = (lists: TeamNameLists): readonly string[] => Object.keys(lists.nouns);

/** §4 п.1: «Дерзкие Барсуки» — обе части во множественном числе. */
export const teamDisplayName = (lists: TeamNameLists, identity: TeamIdentity): string => {
  const adjective = lists.adjectives[identity.adjectiveId];
  const noun = lists.nouns[identity.nounId];

  if (adjective === undefined || noun === undefined) return '';

  return lists.templates.team
    .replace(ADJECTIVE_TOKEN, adjective.plural)
    .replace(NOUN_TOKEN, noun.plural)
    .trim();
};

/**
 * Только существительное названия — «Олени» от «Грозные Олени» (§4 п.1).
 *
 * Общая короткая форма названия из интерфейса убрана сознательно (план 6.4.4):
 * два разных названия с одним зверем она не различает. Эта функция — не её
 * возвращение: звать её можно **только там, где полное имя стоит рядом**, на
 * том же экране. Сейчас это кнопка заслонки, под самой строкой «Передай
 * телефон команде „Грозные Олени“»: спутать не с чем, а кнопка звучит как
 * реплика игроков, а не как подпись к элементу.
 */
export const teamNoun = (lists: TeamNameLists, nounId: string): string =>
  lists.nouns[nounId]?.plural ?? '';

/**
 * §4 п.2: имя игрока — зверь его команды и номер: «Барсук 1». Номер закреплён
 * за игроком на весь вечер, зверь следует за названием команды.
 * Вписанное вручную имя перекрывает сборку.
 */
export const playerDisplayName = (lists: TeamNameLists, nounId: string, player: Player): string => {
  if (player.customName !== null) return player.customName;

  const noun = lists.nouns[nounId];

  if (noun === undefined) return '';

  return lists.templates.player
    .replace(NOUN_TOKEN, noun.singular)
    .replace(NUMBER_TOKEN, String(player.number))
    .trim();
};

/**
 * §4 п.1, SETUP-05/06: барабаны выдают пару «прилагательное + зверь».
 * Занятое соперником в выбор не попадает — двух одинаковых команд не бывает.
 *
 * Берёт идентификаторы, а не списки слов: жребий выпадает одинаково на любом
 * языке, и знать про формы слов ему незачем.
 */
export const spinTeamIdentity = (
  ids: { adjectives: readonly string[]; nouns: readonly string[] },
  random: () => number,
  taken: { adjectives?: readonly string[]; nouns?: readonly string[] } = {},
): TeamIdentity => {
  // Список кончился — лучше повтор, чем команда без названия.
  const free = (ids: readonly string[], used: readonly string[]): readonly string[] => {
    const rest = ids.filter((id) => !used.includes(id));

    return rest.length > 0 ? rest : ids;
  };

  return {
    adjectiveId: pick(free(ids.adjectives, taken.adjectives ?? []), random) ?? '',
    nounId: pick(free(ids.nouns, taken.nouns ?? []), random) ?? '',
  };
};

/**
 * §4 п.2, SETUP-07: состав с постоянными номерами №1…№N.
 * Номер задаёт очередь объясняющих и не меняется никогда.
 */
export const createPlayers = (count: number): readonly Player[] =>
  Array.from({ length: count }, (_, index) => ({
    number: FIRST_PLAYER_NUMBER + index,
    customName: null,
  }));

/**
 * §4 п.2, SETUP-12: игрок переезжает на другую позицию, и номера раздаются
 * заново по порядку — номер означает место в очереди объясняющих, а не самого
 * игрока. Вписанное имя едет вместе с ним.
 */
export const movePlayer = (
  players: readonly Player[],
  from: number,
  to: number,
): readonly Player[] => {
  if (from === to) return players;

  return moveItem(players, from, to).map((player, index) => ({
    ...player,
    number: FIRST_PLAYER_NUMBER + index,
  }));
};

/**
 * §4 п.2, SETUP-08: ручной ввод; пустое имя отклоняется, прежнее остаётся.
 *
 * Вписанное один в один имя по умолчанию — не ручное (`customName: null`):
 * иначе «Кит 1» получило бы кнопку возврата к «Кит 1» и перестало бы
 * следовать за зверем и языком. Имя по умолчанию приходит аргументом — его
 * слова живут в данных языка, которых здесь нет.
 *
 * Проверено скриптом (6.26.1): « Дима » → «Дима»; «   » → прежнее «Аня»;
 * «Кит 2» и « Кит 1 » при таком же имени по умолчанию → null; «кит 1» при
 * «Кит 1» → ручное (сравнение один в один); другие игроки не тронуты.
 */
export const renamePlayer = (
  players: readonly Player[],
  number: number,
  name: string,
  defaultName: string,
): readonly Player[] => {
  const trimmed = name.trim();

  if (trimmed.length === 0) return players;

  const customName = trimmed === defaultName ? null : trimmed;

  return players.map((player) => (player.number === number ? { ...player, customName } : player));
};

/** §4 п.2: вернуть игроку имя по умолчанию — «Барсук 2» вместо вписанного. */
export const resetPlayerName = (players: readonly Player[], number: number): readonly Player[] =>
  players.map((player) => (player.number === number ? { ...player, customName: null } : player));
