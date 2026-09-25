/**
 * Подсчёт очков (§8). Чистые функции: ни состояния, ни случайности —
 * на вход факты хода, на выход изменения балансов.
 *
 * Начисление разбито на два события, потому что в EASY подрыв не завершает
 * ход и его видно на экране судьи сразу (SCORE-05): промежуточные подрывы
 * считает scoreBombHit, завершение хода — scoreTurnEnd. Завершение никогда
 * не пересчитывает уже начисленные подрывы, иначе очки удвоятся.
 *
 * Значения сверены со сценариями SCORE (прогон 2026-09-19):
 *   SCORE-01  NORMAL   GUESSED  ×1          → B +1, A 0
 *   SCORE-02  NORMAL   GUESSED  FAST/LIGHT  → B +2 / +3
 *   SCORE-03  N/HARD   BOMB_HIT             → B  0, A +1
 *   SCORE-04  любой    TIMEOUT              → 0, 0
 *   SCORE-05  EASY     2 подрыва при 0, затем GUESSED → B 0→0→0→1, A 2→3→4
 *   SCORE-06  EASY     подрыв при балансе 3 → B 3→2
 *   §10 п.3   финал    GUESSED ×1 / LIGHTNING → +2 / +6
 *
 * Финал, правила 1.28 (7.0.2.2, 2026-09-25) — скриптом по автомату хода и исправлению итога:
 *   FINAL-04  N/HARD   BOMB_HIT в р5        → B  0, A +2 (в р4 — A +1)
 *   FINAL-04  EASY     подрыв при балансе 3 → B 3→2, A +2 (штраф не удвоен)
 *   FINAL-04  EASY     2 подрыва при 1, GUESSED ×1 → B 1→0→0→+2, A +4
 *   SCORE-13  исправление в р5 на BOMB_HIT → A +2, как у хода, так и кончившегося
 *   FINAL-03/09 магазин: NO_HANDS в р5 → FINAL_NO_HANDS во всех режимах (раньше очков,
 *             после PRANK_USED), в р4 — продаётся; инвариант PRANK_BUILT_INTO_ROUND — только р5
 */

import { GameConfig } from './config';
import type { GameMode, Tempo, TurnOutcome } from './types';

/** Изменение балансов обеих команд за одно событие (§8). */
export type TurnScore = {
  /** Команде, которая объясняла. */
  explainingDelta: number;
  /** Команде, которая ставила мины и судила. */
  miningDelta: number;
};

const NO_CHANGE: TurnScore = { explainingDelta: 0, miningDelta: 0 };

/**
 * §8: W = wordBasePoints × множитель темпа, в финале дополнительно
 * × finalWordMultiplier. «Молния» в финале — 1 × 3 × 2 = 6 очков (§10 п.3).
 */
export const wordPoints = (tempo: Tempo, isFinalRound: boolean): number => {
  const finalMultiplier = isFinalRound ? GameConfig.finalWordMultiplier : 1;

  return GameConfig.wordBasePoints * GameConfig.tempo[tempo].wordMultiplier * finalMultiplier;
};

/**
 * §8: награда минирующей команде за одну сработавшую мину — R, в финале
 * × finalBombMultiplier (§10 п.4). Единственное место, где читается
 * bombHitReward: иначе исправление итога и сам ход разошлись бы в финале.
 */
export const bombHitPoints = (isFinalRound: boolean): number =>
  GameConfig.bombHitReward * (isFinalRound ? GameConfig.finalBombMultiplier : 1);

/**
 * §8, EASY: одно срабатывание мины, ход продолжается.
 * Штраф обрезается текущим балансом — §12 запрещает уходить ниже нуля,
 * поэтому при балансе 0 подрыв ничего не отнимает, но награду A приносит.
 */
export const scoreBombHit = (explainingBalance: number, isFinalRound: boolean): TurnScore => {
  const affordablePenalty = Math.min(
    GameConfig.easyBombPenaltyPoints,
    Math.max(0, explainingBalance),
  );

  return {
    explainingDelta: -affordablePenalty,
    miningDelta: bombHitPoints(isFinalRound),
  };
};

export type TurnEndInput = {
  gameMode: GameMode;
  outcome: TurnOutcome;
  tempo: Tempo;
  isFinalRound: boolean;
};

/**
 * §8: начисление за событие, завершившее ход.
 *
 * В EASY завершить ход может только GUESSED или TIMEOUT (§12), а подрывы
 * к этому моменту уже начислены scoreBombHit — поэтому здесь остаётся
 * только цена слова.
 */
export const scoreTurnEnd = ({
  gameMode,
  outcome,
  tempo,
  isFinalRound,
}: TurnEndInput): TurnScore => {
  if (outcome === 'GUESSED') {
    // Слово засчитано даже если по пути были подрывы (§8, EASY; SCORE-05).
    return { explainingDelta: wordPoints(tempo, isFinalRound), miningDelta: 0 };
  }

  // Правила 1.25: «попытки кончились» считается как «время вышло» — 0 : 0.
  if (outcome === 'TIMEOUT' || outcome === 'ANSWERS_OUT') return NO_CHANGE;

  // BOMB_HIT. В EASY он не завершает ход (§12) — если сюда всё же попали,
  // подрыв уже оплачен scoreBombHit, добавлять нечего.
  if (!GameConfig.modes[gameMode].bombEndsTurn) return NO_CHANGE;

  // NORMAL/HARDCORE: слово не засчитано, минирующая команда получает награду.
  return { explainingDelta: 0, miningDelta: bombHitPoints(isFinalRound) };
};
