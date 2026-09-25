import { loadJson, removeJson, saveJson } from './json-store';
import { StorageKeys } from './keys';

import { FINAL_TWISTS } from '@/game';
import type { FinalTwistId, Game, GameMode, Session, TeamId, WordDifficulty } from '@/game';

/**
 * Снимок вечера (§14): имена, счёт побед, колоды пакостей и текущая партия —
 * всё, что нужно кнопке «Продолжить» (RESUME-01…03).
 *
 * Снимок — кэш удобств, а не источник истины: чужая версия или повреждённое
 * значение молча отбрасываются (json-store), и пользователь теряет ровно одну
 * кнопку. Поэтому версия поднимается при **любом** изменении типов src/game,
 * даже безобидном: восстановить полупонятный снимок дороже, чем начать заново.
 *
 * Таймеры переживают перезапуск сами: в снимке лежат отметки `revealedAt` и
 * `startedAt`, а остаток времени считается от `Date.now()` (§6, JUDGE-08).
 * Закрытая посреди партии игра лежит в снимке на паузе (`pausedAt`, правила
 * 1.23): отметки сдвинутся при возобновлении, и ночь не съест таймер.
 */

const SESSION_VERSION = 19;

/** Единственный слот витрины, который бывает пустым: «троек» нет в EASY (§9). */
const OPTIONAL_OFFER_TIER = 3;

const TEAM_IDS: readonly TeamId[] = ['FIRST', 'SECOND'];
const GAME_MODES: readonly GameMode[] = ['EASY', 'NORMAL', 'HARDCORE'];
const GAME_STAGES: readonly Game['stage'][] = ['SETUP', 'ROUND', 'FINAL', 'BLITZ', 'FINISHED'];
const WORD_DIFFICULTIES: readonly WordDifficulty[] = ['SIMPLE', 'MEDIUM', 'HARD'];

type Fields = Record<string, unknown>;

const asFields = (value: unknown): Fields | null =>
  typeof value === 'object' && value !== null ? (value as Fields) : null;

const isStringArray = (value: unknown): boolean =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** Пара «по одной записи на команду»: ключи FIRST и SECOND обязаны быть обоими. */
const isByTeam = (value: unknown, isItem: (item: unknown) => boolean): boolean => {
  const fields = asFields(value);

  return fields !== null && TEAM_IDS.every((id) => isItem(fields[id]));
};

const isTeam = (value: unknown): boolean => {
  const team = asFields(value);

  if (team === null) return false;

  // Имена не хранятся строками (§4): у команды лежат идентификаторы, у игрока
  // номер и вписанное вручную имя, которого может и не быть.
  return (
    typeof team.id === 'string' &&
    typeof team.adjectiveId === 'string' &&
    typeof team.nounId === 'string' &&
    Array.isArray(team.players) &&
    team.players.every((player) => {
      const fields = asFields(player);

      return (
        fields !== null &&
        typeof fields.number === 'number' &&
        (fields.customName === null || typeof fields.customName === 'string')
      );
    })
  );
};

const isTeamGameState = (value: unknown): boolean => {
  const state = asFields(value);

  if (state === null) return false;

  const offer = asFields(state.prankOffer);

  return (
    typeof state.balance === 'number' &&
    typeof state.bombHitsSuffered === 'number' &&
    typeof state.nextExplainerIndex === 'number' &&
    Array.isArray(state.usedPrankTiers) &&
    state.usedPrankTiers.every((tier) => tier === 1 || tier === 2 || tier === 3) &&
    offer !== null &&
    [1, 2, 3].every((tier) => {
      // Слот категории 3 пуст в EASY (правила 1.27) — это не повреждение.
      if (tier === OPTIONAL_OFFER_TIER && offer[tier] === null) return true;

      const card = asFields(offer[tier]);

      return card !== null && typeof card.id === 'string' && card.tier === tier;
    })
  );
};

const isPrankDecks = (value: unknown): boolean => {
  const decks = asFields(value);

  if (decks === null) return false;

  return [1, 2, 3].every((tier) => {
    const deck = asFields(decks[tier]);

    return deck !== null && isStringArray(deck.draw) && isStringArray(deck.discard);
  });
};

/** §10 п.6: подвох — только из набора; чужое значение значит повреждённый снимок. */
const isFinalTwist = (value: unknown): boolean => FINAL_TWISTS.includes(value as FinalTwistId);

const isFinalTwistDeck = (value: unknown): boolean => {
  const deck = asFields(value);

  return (
    deck !== null &&
    Array.isArray(deck.draw) &&
    deck.draw.every(isFinalTwist) &&
    Array.isArray(deck.discard) &&
    deck.discard.every(isFinalTwist)
  );
};

const isCount = (value: unknown): boolean => typeof value === 'number' && value >= 0;

/** Правила 1.33: копилка званий вечера. */
const isEveningStats = (value: unknown): boolean => {
  const stats = asFields(value);

  return (
    stats !== null &&
    isByTeam(stats.mines, (mines) => {
      const fields = asFields(mines);

      return fields !== null && isCount(fields.placed) && isCount(fields.hit);
    }) &&
    Array.isArray(stats.explainers) &&
    stats.explainers.every((entry) => {
      const fields = asFields(entry);

      return (
        fields !== null &&
        TEAM_IDS.includes(fields.team as TeamId) &&
        typeof fields.player === 'number' &&
        isCount(fields.blasts) &&
        isCount(fields.sprintPoints)
      );
    })
  );
};

const isGame = (value: unknown): boolean => {
  const game = asFields(value);

  if (game === null) return false;

  const turn = asFields(game.currentTurn);

  return (
    GAME_MODES.includes(game.gameMode as GameMode) &&
    typeof game.wordPackId === 'string' &&
    GAME_STAGES.includes(game.stage as Game['stage']) &&
    typeof game.round === 'number' &&
    TEAM_IDS.includes(game.firstTeam as TeamId) &&
    isByTeam(game.teamStates, isTeamGameState) &&
    Array.isArray(game.rounds) &&
    Array.isArray(game.blitzRounds) &&
    (game.pausedAt === null || typeof game.pausedAt === 'number') &&
    (game.finalTwist === null || isFinalTwist(game.finalTwist)) &&
    (game.blitzLead === null || TEAM_IDS.includes(game.blitzLead as TeamId)) &&
    (game.currentBlitzTurn === null || asFields(game.currentBlitzTurn) !== null) &&
    // Правила 1.28: ничья — FRIENDSHIP_WIN; прежний 'DRAW' — чужой снимок.
    (game.result === null ||
      game.result === 'FRIENDSHIP_WIN' ||
      TEAM_IDS.includes(game.result as TeamId)) &&
    (game.currentTurn === null || (turn !== null && typeof turn.state === 'string'))
  );
};

const isSession = (value: unknown): value is Session => {
  const session = asFields(value);

  if (session === null) return false;

  return (
    isByTeam(session.teams, isTeam) &&
    GAME_MODES.includes(session.gameMode as GameMode) &&
    typeof session.wordPackId === 'string' &&
    (session.difficulty === null ||
      WORD_DIFFICULTIES.includes(session.difficulty as WordDifficulty)) &&
    isByTeam(session.wins, (wins) => typeof wins === 'number') &&
    isPrankDecks(session.prankDecks) &&
    isFinalTwistDeck(session.finalTwistDeck) &&
    isEveningStats(session.eveningStats) &&
    (session.game === null || isGame(session.game))
  );
};

export const saveSession = async (session: Session): Promise<void> => {
  await saveJson(StorageKeys.session, SESSION_VERSION, session);
};

export const loadSession = async (): Promise<Session | null> =>
  loadJson(StorageKeys.session, SESSION_VERSION, isSession);

/** «Новый вечер» и «Новая игра» поверх недоигранной партии (EVENING-02, LAUNCH-04). */
export const clearSession = async (): Promise<void> => {
  await removeJson(StorageKeys.session);
};
