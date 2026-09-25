import type { EveningStats, ExplainerStats, FinishedTurn, Game, PlayerRef, TeamId } from './types';

/**
 * §14, правила 1.33: звания вечера.
 *
 * «Сапёр» — команде (мины вписывает вся команда), «Ходячая мина» и
 * «Спринтер» — объясняющим. Звание получает значение больше нуля, равные
 * делят его. Копится только сыгранная до конца партия и только её раунды:
 * в блице нет ни мин, ни темпа.
 *
 * Проверено одноразовым скриптом (2026-09-25):
 * - EVENING-03: Совы 5/20, Киты 3/18 → «Сапёр» Совы; Дима 3 подрыва →
 *   «Ходячая мина»; Аня 5 (молния) + 3 (быстрый) → «Спринтер»; брошенная
 *   партия (50 очков, 10 подрывов) не посчитана;
 * - ноль и пустой вечер → ни одного звания;
 * - равенство: по 3 подрыва у двоих → оба; точность 1/3 и 2/6 → обе команды.
 */

export type EveningTitles = {
  sapper: readonly TeamId[];
  walkingMine: readonly PlayerRef[];
  sprinter: readonly PlayerRef[];
};

export const EMPTY_EVENING_STATS: EveningStats = {
  mines: { FIRST: { placed: 0, hit: 0 }, SECOND: { placed: 0, hit: 0 } },
  explainers: [],
};

const SPRINT_TEMPOS = new Set(['FAST', 'LIGHTNING']);

const isSameExplainer = (a: PlayerRef, b: PlayerRef): boolean =>
  a.team === b.team && a.player === b.player;

/** Отгаданное на быстром темпе — очки «Спринтера»; штраф EASY в минус не уводит. */
const sprintPointsOf = (turn: FinishedTurn): number =>
  turn.outcome === 'GUESSED' && SPRINT_TEMPOS.has(turn.tempo)
    ? Math.max(0, turn.pointsExplaining)
    : 0;

const addTurn = (stats: EveningStats, turn: FinishedTurn): EveningStats => {
  const mining = stats.mines[turn.miningTeam];
  const hits = turn.hitBombWords.length;
  const ref: PlayerRef = { team: turn.explainingTeam, player: turn.explainer };
  const known = stats.explainers.find((entry) => isSameExplainer(entry, ref));
  const updated: ExplainerStats = {
    ...ref,
    blasts: (known?.blasts ?? 0) + hits,
    sprintPoints: (known?.sprintPoints ?? 0) + sprintPointsOf(turn),
  };

  return {
    mines: {
      ...stats.mines,
      [turn.miningTeam]: { placed: mining.placed + turn.bombWords.length, hit: mining.hit + hits },
    },
    explainers:
      known === undefined
        ? [...stats.explainers, updated]
        : stats.explainers.map((entry) => (entry === known ? updated : entry)),
  };
};

/** Недоигранная партия в звания не входит (правила 1.33). */
export const addGameToStats = (stats: EveningStats, game: Game): EveningStats =>
  game.result === null ? stats : game.rounds.flatMap((round) => round.turns).reduce(addTurn, stats);

/** Все с наибольшим значением, если оно больше нуля. */
const leaders = <T>(items: readonly T[], valueOf: (item: T) => number): readonly T[] => {
  const best = Math.max(0, ...items.map(valueOf));

  return best === 0 ? [] : items.filter((item) => valueOf(item) === best);
};

const accuracy = ({ placed, hit }: { placed: number; hit: number }): number =>
  placed === 0 ? 0 : hit / placed;

const toRef = ({ team, player }: ExplainerStats): PlayerRef => ({ team, player });

export const eveningTitles = (stats: EveningStats): EveningTitles => ({
  sapper: leaders<TeamId>(['FIRST', 'SECOND'], (team) => accuracy(stats.mines[team])),
  walkingMine: leaders(stats.explainers, (entry) => entry.blasts).map(toRef),
  sprinter: leaders(stats.explainers, (entry) => entry.sprintPoints).map(toRef),
});
