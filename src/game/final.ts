/**
 * «Финал» (§10, правила 1.28): чем последний раунд отличается от остальных.
 *
 * Отдельный модуль, потому что о финале спрашивают и магазин, и подсчёт, и
 * ход партии, а `game-flow.ts` сам зависит от магазина — вопрос «финал ли это»
 * оттуда замкнул бы импорты в круг.
 */

import { GameConfig } from './config';
import type { PrankId } from './types';

/** §10: последний раунд партии — «Финал». */
export const isFinalRound = (round: number): boolean => round === GameConfig.roundsTotal;

/**
 * §10 п.5: «без жестов» в финале — правило раунда, поэтому пакость, которая
 * говорит то же самое, там не продаётся: за очки купили бы то, что и так действует.
 */
const PRANK_BUILT_INTO_FINAL: PrankId = 'NO_HANDS';

/** §10 п.5, FINAL-03/09: карта в витрине есть, но в этом раунде не продаётся. */
export const isPrankBuiltIntoRound = (prankId: PrankId, round: number): boolean =>
  isFinalRound(round) && prankId === PRANK_BUILT_INTO_FINAL;
