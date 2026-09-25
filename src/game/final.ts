/**
 * «Финал» (§10, правила 1.28): чем последний раунд отличается от остальных.
 *
 * Отдельный модуль, потому что о финале спрашивают и магазин, и подсчёт, и
 * ход партии, а `game-flow.ts` сам зависит от магазина — вопрос «финал ли это»
 * оттуда замкнул бы импорты в круг.
 *
 * Подвох финала сверен скриптом (7.0.2.3, 2026-09-25) — чистый слой с сидом и
 * store на настоящем json-store под dev-инвариантами:
 *   FINAL-08  три партии вечера: BLIND_TEMPO, MORE_MINES, затем колода
 *             перетасована; повторный вход в финал второй карты не тянет
 *   FINAL-08  «Мин +2»: 9 полей (EASY 7), в р4 не действует, докупка сверх —
 *             до maxExtraMines; «Темп вслепую» норму не трогает
 *   FINAL-08  «Темп вслепую»: до раскрытия выбор принят, после — отказ, не
 *             выбранный фиксируется NORMAL при переходе к судье
 *   INV-11    после финала, брошенной партии и «Новой игры» все карты учтены;
 *             потерянный подвох, подвох в р3 и финал без подвоха — нарушения
 *   снимок    версия 13, колода подвохов читается, партия store — без нарушений
 *
 * Подвохи 1.32 сверены скриптом (7.0.4, 2026-09-25):
 *   FINAL-11  «Полвремени» в р5: 30 / 15 / 8 с, в р4 и без подвоха — 60 / 30 / 15;
 *             дедлайн «Молнии» — 8 с; на 31-й секунде «Прогулки» — TIMEOUT
 *   FINAL-10  «Без разминирования» в р5 — TWIST_NO_DISARM во всех режимах, раньше
 *             «не хватает очков»; в р4 и под другим подвохом — можно; снятая мина
 *             под подвохом — нарушение §12
 *   FINAL-08  четыре партии — четыре разных подвоха, колода учтена (INV-11)
 */

import { GameConfig } from './config';
import { shuffle } from './shuffle';
import type { FinalTwistDeck, FinalTwistId, PrankId, Tempo } from './types';

/** §10: последний раунд партии — «Финал». */
export const isFinalRound = (round: number): boolean => round === GameConfig.roundsTotal;

// ─── Подвох финала (§10 п.6) ─────────────────────────────────────────────

/** Набор подвохов, §10 таблица: стартовые два (1.28) и два из плана 7.0.4 (1.32). */
export const FINAL_TWISTS: readonly FinalTwistId[] = [
  'MORE_MINES',
  'BLIND_TEMPO',
  'NO_DISARM',
  'HALF_TIME',
];

export const createFinalTwistDeck = (random: () => number): FinalTwistDeck => ({
  draw: shuffle(FINAL_TWISTS, random),
  discard: [],
});

export type FinalTwistDraw = {
  twist: FinalTwistId;
  /** Колода без вытянутой карты и, если понадобилось, с перетасованным отбоем. */
  deck: FinalTwistDeck;
};

/**
 * §10 п.6, FINAL-08: верхняя карта колоды. Кончилась — отбой перетасовывается
 * и становится колодой, как у пакостей (§9). Пусто и там, и там — значит, все
 * карты у партий, чего при одной партии за раз не бывает; тогда колода
 * собирается из набора заново, а не падает посреди вечера.
 */
export const drawFinalTwist = (deck: FinalTwistDeck, random: () => number): FinalTwistDraw => {
  const pile = deck.draw.length > 0 ? deck.draw : shuffle(deck.discard, random);
  const source = pile.length > 0 ? pile : shuffle(FINAL_TWISTS, random);
  const [twist, ...rest] = source;

  if (twist === undefined) throw new Error('Набор подвохов финала пуст');

  return { twist, deck: { draw: rest, discard: deck.draw.length > 0 ? deck.discard : [] } };
};

/** §10 п.6: сыгранный подвох уходит в отбой и вернётся после перетасовки. */
export const discardFinalTwist = (deck: FinalTwistDeck, twist: FinalTwistId): FinalTwistDeck => ({
  draw: deck.draw,
  discard: [...deck.discard, twist],
});

/**
 * §10 п.6, «Мин +2»: сколько полей подвох добавляет к норме раунда — только в
 * финале и только под этим подвохом. Не покупка: maxExtraMines не трогает.
 */
export const twistExtraMines = (round: number, finalTwist: FinalTwistId | null): number =>
  isFinalRound(round) && finalTwist === 'MORE_MINES' ? GameConfig.finalTwistMines : 0;

/**
 * §10 п.6, «Темп вслепую»: темп выбирают до того, как увидели слово, — с
 * первым раскрытием слова выбор запирается; не выбранный
 * остаётся обычным, потому что ход и так начинается с NORMAL.
 */
export const isTempoLockedByTwist = (
  round: number,
  finalTwist: FinalTwistId | null,
  isWordRevealed: boolean,
): boolean => isFinalRound(round) && finalTwist === 'BLIND_TEMPO' && isWordRevealed;

/** §10 п.6: сейчас финал под «Темпом вслепую» — экрану пора предупредить. */
export const isBlindTempoTurn = (round: number, finalTwist: FinalTwistId | null): boolean =>
  isFinalRound(round) && finalTwist === 'BLIND_TEMPO';

/**
 * §10 п.5: «без жестов» в финале — правило раунда, поэтому пакость, которая
 * говорит то же самое, там не продаётся: за очки купили бы то, что и так действует.
 */
const PRANK_BUILT_INTO_FINAL: PrankId = 'NO_HANDS';

/** §10 п.5, FINAL-03/09: карта в витрине есть, но в этом раунде не продаётся. */
export const isPrankBuiltIntoRound = (prankId: PrankId, round: number): boolean =>
  isFinalRound(round) && prankId === PRANK_BUILT_INTO_FINAL;

/**
 * §10 п.6, «Полвремени» (правила 1.32): длительность темпа хода. В финале под
 * этим подвохом — вдвое короче с округлением вверх (30 / 15 / 8 с), иначе как
 * в таблице темпов. Единственное место, где читается `durationSec`: дедлайн
 * хода, таймер судьи и подпись на карточке темпа обязаны совпадать.
 */
export const tempoDurationSec = (
  tempo: Tempo,
  round: number,
  finalTwist: FinalTwistId | null,
): number => {
  const base = GameConfig.tempo[tempo].durationSec;

  if (!isFinalRound(round) || finalTwist !== 'HALF_TIME') return base;

  return Math.ceil(base * GameConfig.finalTwistTempoFactor);
};

/** §10 п.6, «Без разминирования» (правила 1.32): в финале мины не снимаются. */
export const isDisarmBlockedByTwist = (round: number, finalTwist: FinalTwistId | null): boolean =>
  isFinalRound(round) && finalTwist === 'NO_DISARM';
