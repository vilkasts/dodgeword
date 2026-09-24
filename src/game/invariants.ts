/**
 * Инварианты правил (§12, INV-01…09) — проверки, которые в dev-режиме
 * прогоняются после каждого перехода.
 *
 * Модуль возвращает список нарушений, а не падает сам: `__DEV__` — глобальная
 * переменная React Native, а src/game обязан оставаться платформенно-чистым
 * (ARCHITECTURE §3). Ронять приложение решает store.
 *
 * Часть инвариантов §12 здесь не проверяется, потому что нарушить их нельзя:
 * «таймер не идёт до раскрытия шторки» держит turnDeadlineAt (null при
 * revealedAt === null), «ровно три карты в витрине» — тип PrankOffer,
 * «ход завершается одним событием» — состояние RESULT, из которого нет
 * переходов. Проверка того, что и так недостижимо, создаёт лишь видимость
 * покрытия.
 */

import { GameConfig } from './config';
import { minesForRound } from './game-flow';
import { normalizeWord } from './mines';
import { activeBombWords } from './turn-machine';
import type { GameMode, Game, Turn } from './types';

export type InvariantCode =
  | 'NEGATIVE_BALANCE'
  | 'TOO_MANY_EXTRA_MINES'
  | 'TOO_MANY_BOMB_WORDS'
  | 'DUPLICATE_BOMB_WORD'
  | 'BOMB_WORD_IS_TARGET'
  | 'LOCKED_FEATURE_USED'
  | 'BOMB_HIT_ENDED_EASY_TURN'
  | 'UNKNOWN_BOMB_HIT'
  | 'TOO_MANY_WRONG_ANSWERS'
  | 'ANSWERS_OUT_WITHOUT_LIMIT'
  | 'UNKNOWN_DISARMED_BOMB'
  | 'WRONG_OFFER_TIER'
  | 'TOO_MANY_TURNS_IN_ROUND'
  | 'TEAM_PLAYED_TWICE';

export type InvariantViolation = {
  code: InvariantCode;
  message: string;
};

const violation = (code: InvariantCode, message: string): InvariantViolation => ({ code, message });

/** §12: проверки одного хода. */
export const checkTurn = (turn: Turn, gameMode: GameMode): readonly InvariantViolation[] => {
  const violations: InvariantViolation[] = [];
  // §5: раскрытие по раундам — свойство режима (правила 1.25).
  const unlocks = GameConfig.modes[gameMode].unlocksAtRound;

  // INV-03: докупок не больше нормы (§9).
  if (turn.extraMines > GameConfig.maxExtraMines) {
    violations.push(
      violation(
        'TOO_MANY_EXTRA_MINES',
        `Докуплено мин: ${turn.extraMines}, максимум ${GameConfig.maxExtraMines}`,
      ),
    );
  }

  // INV-04: до своего раунда возможности закрыты (§5).
  if (turn.round < unlocks.shop && turn.activePrank !== null) {
    violations.push(
      violation('LOCKED_FEATURE_USED', `Пакость в раунде ${turn.round}: магазин ещё закрыт`),
    );
  }

  if (turn.state === 'SHOP' || turn.state === 'HANDOVER_TO_EXPLAINER') return violations;

  const target = normalizeWord(turn.targetWord);
  const seen = new Set<string>();

  for (const bombWord of turn.bombWords) {
    const normalized = normalizeWord(bombWord);

    if (normalized === target) {
      violations.push(violation('BOMB_WORD_IS_TARGET', `Мина совпадает со словом: ${bombWord}`));
    }

    if (seen.has(normalized)) {
      violations.push(violation('DUPLICATE_BOMB_WORD', `Мина повторяется: ${bombWord}`));
    }

    seen.add(normalized);
  }

  // INV-03: вписано не больше нормы раунда и докупленных; снятая мина остаётся
  // в списке (правила 1.18), поэтому живых на одну меньше — но не вписанных.
  const maxBombWords = minesForRound(turn.round) + turn.extraMines;

  if (turn.bombWords.length > maxBombWords) {
    violations.push(
      violation(
        'TOO_MANY_BOMB_WORDS',
        `Мин ${turn.bombWords.length}, допустимо не больше ${maxBombWords}`,
      ),
    );
  }

  if (turn.state === 'MINE_SETUP') return violations;

  // INV-04: разминирование доступно не раньше своего раунда (§5).
  if (turn.disarmedBombIndex !== null && turn.round < unlocks.disarm) {
    violations.push(
      violation(
        'LOCKED_FEATURE_USED',
        `Разминирование в раунде ${turn.round}: доступно с ${unlocks.disarm}-го`,
      ),
    );
  }

  // §6 экран 2: снять можно только вписанную мину — номер из списка хода.
  if (turn.disarmedBombIndex !== null && turn.bombWords[turn.disarmedBombIndex] === undefined) {
    violations.push(
      violation(
        'UNKNOWN_DISARMED_BOMB',
        `Снята мина №${turn.disarmedBombIndex + 1}, а вписано ${turn.bombWords.length}`,
      ),
    );
  }

  if (turn.state === 'EXPLAINER_SETUP') return violations;

  // INV-04: до раунда темпа он только обычный (§5; в HARDCORE темп с 1-го).
  if (turn.round < unlocks.tempo && turn.tempo !== 'NORMAL') {
    violations.push(
      violation('LOCKED_FEATURE_USED', `Темп ${turn.tempo} в раунде ${turn.round}: выбор закрыт`),
    );
  }

  if (turn.state === 'HANDOVER_TO_JUDGE' || turn.state === 'JUDGE_SETUP') return violations;

  // §12: сработать может только своя мина, и каждая не больше раза.
  const hits = new Set<string>();

  for (const hit of turn.hitBombWords) {
    // Снятая разминированием мина сработать не может (JUDGE-02).
    if (!activeBombWords(turn.bombWords, turn.disarmedBombIndex).includes(hit)) {
      violations.push(violation('UNKNOWN_BOMB_HIT', `Подрыв на чужом слове: ${hit}`));
    }

    if (hits.has(hit)) {
      violations.push(violation('UNKNOWN_BOMB_HIT', `Мина сработала дважды: ${hit}`));
    }

    hits.add(hit);
  }

  // §12, правила 1.25: неверных ответов не больше нормы режима, и только в
  // режиме, где их считают; исход ANSWERS_OUT — только там же.
  const answersLimit = GameConfig.modes[gameMode].answersPerTurn ?? 0;

  if (turn.wrongAnswers < 0 || turn.wrongAnswers > answersLimit) {
    violations.push(
      violation(
        'TOO_MANY_WRONG_ANSWERS',
        `Неверных ответов: ${turn.wrongAnswers}, в режиме ${gameMode} можно ${answersLimit}`,
      ),
    );
  }

  if (turn.state === 'RESULT' && turn.outcome === 'ANSWERS_OUT' && answersLimit === 0) {
    violations.push(
      violation('ANSWERS_OUT_WITHOUT_LIMIT', `Исход «попытки кончились» в режиме ${gameMode}`),
    );
  }

  // INV-05: в EASY подрыв ход не завершает (§8).
  const endsTurn = GameConfig.modes[gameMode].bombEndsTurn;

  if (turn.state === 'RESULT' && turn.outcome === 'BOMB_HIT' && !endsTurn) {
    violations.push(
      violation('BOMB_HIT_ENDED_EASY_TURN', 'В лёгком режиме ход не может закончиться подрывом'),
    );
  }

  // §12, правила 1.24: в NORMAL/HARDCORE подрыв — ровно одна мина и только
  // при исходе BOMB_HIT; исправленный итог обязан держать то же.
  const expectedHits = turn.state === 'RESULT' && turn.outcome === 'BOMB_HIT' ? 1 : 0;

  if (turn.state === 'RESULT' && endsTurn && turn.hitBombWords.length !== expectedHits) {
    violations.push(
      violation(
        'UNKNOWN_BOMB_HIT',
        `Исход ${turn.outcome} с подрывами: ${turn.hitBombWords.length}, ожидалось ${expectedHits}`,
      ),
    );
  }

  return violations;
};

/** §12: проверки партии целиком. */
export const checkGame = (game: Game): readonly InvariantViolation[] => {
  const violations: InvariantViolation[] = [];

  // INV-01: баланс никогда не отрицательный (§8).
  for (const team of ['FIRST', 'SECOND'] as const) {
    const { balance, prankOffer } = game.teamStates[team];

    if (balance < 0) {
      violations.push(violation('NEGATIVE_BALANCE', `Баланс команды ${team}: ${balance}`));
    }

    // INV-08: в каждом слоте витрины карта своей категории (§9).
    for (const tier of [1, 2, 3] as const) {
      if (prankOffer[tier].tier !== tier) {
        violations.push(
          violation(
            'WRONG_OFFER_TIER',
            `В слоте ${tier} команды ${team} карта категории ${prankOffer[tier].tier}`,
          ),
        );
      }
    }
  }

  // §12: в раунде каждая команда ходит ровно один раз.
  for (const round of game.rounds) {
    if (round.turns.length > 2) {
      violations.push(
        violation(
          'TOO_MANY_TURNS_IN_ROUND',
          `В раунде ${round.number} ходов: ${round.turns.length}`,
        ),
      );
    }

    const teams = round.turns.map((turn) => turn.explainingTeam);

    if (teams.length === 2 && teams[0] === teams[1]) {
      violations.push(
        violation('TEAM_PLAYED_TWICE', `В раунде ${round.number} дважды объясняла одна команда`),
      );
    }
  }

  if (game.currentTurn !== null) {
    violations.push(...checkTurn(game.currentTurn, game.gameMode));
  }

  return violations;
};

/**
 * Падает с перечнем нарушений. Зовётся только в dev-режиме — решение принимает
 * store, потому что здесь о платформе ничего не известно.
 */
export const assertNoViolations = (violations: readonly InvariantViolation[]): void => {
  if (violations.length === 0) return;

  const details = violations.map(({ code, message }) => `${code}: ${message}`).join('\n');

  throw new Error(`Нарушены инварианты правил (§12):\n${details}`);
};
