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
 * revealedAt === null), «по одной карте на категорию» — тип PrankOffer,
 * «ход завершается одним событием» — состояние RESULT, из которого нет
 * переходов. Проверка того, что и так недостижимо, создаёт лишь видимость
 * покрытия.
 */

import { GameConfig } from './config';
import { FINAL_TWISTS, isDisarmBlockedByTwist, isPrankBuiltIntoRound } from './final';
import { blitzScore, minesForRound } from './game-flow';
import { normalizeWord } from './mines';
import { isPrankInMode, prankTiersForMode } from './shop';
import { activeBombWords, answersLimit } from './turn-machine';
import type { FinalTwistId, GameMode, Game, Session, Turn } from './types';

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
  | 'PRANK_NOT_IN_MODE'
  | 'PRANK_BUILT_INTO_ROUND'
  | 'TOO_MANY_TURNS_IN_ROUND'
  | 'TEAM_PLAYED_TWICE'
  | 'FINAL_TWIST_OUT_OF_FINAL'
  | 'FINAL_TWIST_MISSING'
  | 'FINAL_TWISTS_UNACCOUNTED'
  | 'DISARMED_UNDER_TWIST'
  | 'DISARMED_BEFORE_REVEAL'
  | 'BLITZ_WITHOUT_CLOSE_SCORE'
  | 'TOO_MANY_BLITZ_ROUNDS'
  | 'BLITZ_WORDS_OVER_LIMIT'
  | 'BLITZ_GUESS_NOT_SHOWN';

export type InvariantViolation = {
  code: InvariantCode;
  message: string;
};

const violation = (code: InvariantCode, message: string): InvariantViolation => ({ code, message });

/** §12: проверки одного хода. */
export const checkTurn = (
  turn: Turn,
  gameMode: GameMode,
  finalTwist: FinalTwistId | null,
): readonly InvariantViolation[] => {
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

  // INV-10 (правила 1.27): пакость хода — из режима партии.
  if (turn.activePrank !== null && !isPrankInMode(turn.activePrank.prank.id, gameMode)) {
    violations.push(
      violation('PRANK_NOT_IN_MODE', `Пакость ${turn.activePrank.prank.id} в режиме ${gameMode}`),
    );
  }

  // §12 (правила 1.28): в финале «Руки за спиной» не покупается — это правило раунда.
  if (turn.activePrank !== null && isPrankBuiltIntoRound(turn.activePrank.prank.id, turn.round)) {
    violations.push(
      violation('PRANK_BUILT_INTO_ROUND', `Пакость ${turn.activePrank.prank.id} куплена в финале`),
    );
  }

  // §12 (правила 1.32): под «Без разминирования» в финальном ходу снятой мины нет.
  if (
    'disarmedBombIndex' in turn &&
    turn.disarmedBombIndex !== null &&
    isDisarmBlockedByTwist(turn.round, finalTwist)
  ) {
    violations.push(
      violation(
        'DISARMED_UNDER_TWIST',
        `Мина №${turn.disarmedBombIndex + 1} снята под «Без разминирования»`,
      ),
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
  // «Мин +2» (§10 п.6) — часть нормы финала, её тоже не превысить.
  const maxBombWords = minesForRound(turn.round, gameMode, finalTwist) + turn.extraMines;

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

  if (turn.state === 'EXPLAINER_SETUP') {
    // §12 (правила 1.39): вслепую не разминируют. Проверяется только здесь:
    // дальше отметка раскрытия у хода уже судейская, а не объясняющего.
    if (turn.disarmedBombIndex !== null && turn.revealedAt === null) {
      violations.push(
        violation(
          'DISARMED_BEFORE_REVEAL',
          `Мина №${turn.disarmedBombIndex + 1} снята до раскрытия слова`,
        ),
      );
    }

    return violations;
  }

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

  // §12, правила 1.25/1.27: неверных ответов не больше лимита хода, и только в
  // ходу, где их считают (HARDCORE или «Ответ по слову»); ANSWERS_OUT — там же.
  const limit = answersLimit(turn.activePrank, gameMode) ?? 0;

  if (turn.wrongAnswers < 0 || turn.wrongAnswers > limit) {
    violations.push(
      violation(
        'TOO_MANY_WRONG_ANSWERS',
        `Неверных ответов: ${turn.wrongAnswers}, в этом ходу ${gameMode} можно ${limit}`,
      ),
    );
  }

  if (turn.state === 'RESULT' && turn.outcome === 'ANSWERS_OUT' && limit === 0) {
    violations.push(
      violation('ANSWERS_OUT_WITHOUT_LIMIT', `Исход «попытки кончились» без лимита, ${gameMode}`),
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

    // INV-08: в каждом слоте витрины карта своей категории (§9), слоты — ровно
    // категории режима, и карты — из режима партии (INV-10, правила 1.27).
    const modeTiers = prankTiersForMode(game.gameMode);

    for (const tier of [1, 2, 3] as const) {
      const card = prankOffer[tier];

      if ((card === null) === modeTiers.includes(tier)) {
        violations.push(
          violation(
            'WRONG_OFFER_TIER',
            `Слот ${tier} команды ${team} не по режиму ${game.gameMode}`,
          ),
        );
      }

      if (card === null) continue;

      if (card.tier !== tier) {
        violations.push(
          violation(
            'WRONG_OFFER_TIER',
            `В слоте ${tier} команды ${team} карта категории ${card.tier}`,
          ),
        );
      }

      if (!isPrankInMode(card.id, game.gameMode)) {
        violations.push(
          violation(
            'PRANK_NOT_IN_MODE',
            `В витрине ${team} карта ${card.id}, режим ${game.gameMode}`,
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

  // §12 (правила 1.28): блиц бывает ровно тогда, когда после финала разрыв не
  // больше blitzMaxGap. Очки блица уже в балансах (applyBlitzTurn) — разрыв
  // «после финала» восстанавливается вычитанием их обратно.
  if (game.blitzRounds.length > 0) {
    const blitzPoints = { FIRST: 0, SECOND: 0 };

    for (const round of game.blitzRounds) {
      for (const turn of round.turns) blitzPoints[turn.team] += blitzScore(turn);
    }

    const gap = Math.abs(
      game.teamStates.FIRST.balance -
        blitzPoints.FIRST -
        (game.teamStates.SECOND.balance - blitzPoints.SECOND),
    );

    if (gap > GameConfig.blitzMaxGap) {
      violations.push(violation('BLITZ_WITHOUT_CLOSE_SCORE', `Блиц при разрыве ${gap}`));
    }
  }

  if (game.blitzRounds.length > GameConfig.blitzMaxSeries) {
    violations.push(violation('TOO_MANY_BLITZ_ROUNDS', `Серий блица: ${game.blitzRounds.length}`));
  }

  // §11: в ходу блица решено не больше лимита, угаданные — из решённых.
  const blitzTurns = [
    ...game.blitzRounds.flatMap((round) => round.turns),
    ...(game.currentBlitzTurn === null ? [] : [game.currentBlitzTurn]),
  ];

  for (const turn of blitzTurns) {
    if (turn.shownWords.length > GameConfig.blitzWordsMax) {
      violations.push(
        violation(
          'BLITZ_WORDS_OVER_LIMIT',
          `Блиц-ход ${turn.team}: слов ${turn.shownWords.length}`,
        ),
      );
    }

    if (turn.guessedWords.some((word) => !turn.shownWords.includes(word))) {
      violations.push(
        violation('BLITZ_GUESS_NOT_SHOWN', `Блиц-ход ${turn.team}: угадано не показанное`),
      );
    }
  }

  // INV-11: до финала подвоха нет, в финале — ровно один (§10 п.6).
  // Раунд «меньше пятого», а не «не пятый»: после финального хода номер уже 6,
  // а подвох законно остаётся у партии до экрана итога.
  if (game.round < GameConfig.roundsTotal && game.finalTwist !== null) {
    violations.push(
      violation('FINAL_TWIST_OUT_OF_FINAL', `Подвох ${game.finalTwist} в раунде ${game.round}`),
    );
  }

  if (game.stage === 'FINAL' && game.finalTwist === null) {
    violations.push(violation('FINAL_TWIST_MISSING', 'Финал начат без подвоха'));
  }

  if (game.currentTurn !== null) {
    violations.push(...checkTurn(game.currentTurn, game.gameMode, game.finalTwist));
  }

  return violations;
};

/**
 * INV-11: все карты подвохов вечера учтены — каждая ровно в одном месте:
 * колода, отбой или идущая партия. У законченной партии подвох уже вернулся в
 * отбой (`applyGameToSession`), хотя партия его ещё помнит для экрана итога,
 * поэтому считается подвох только незаконченной.
 */
export const checkSession = (session: Session): readonly InvariantViolation[] => {
  const { game, finalTwistDeck } = session;
  const inGame = game !== null && game.stage !== 'FINISHED' && game.finalTwist !== null;
  const held = [...finalTwistDeck.draw, ...finalTwistDeck.discard];
  const all = inGame && game.finalTwist !== null ? [...held, game.finalTwist] : held;
  const isExact =
    all.length === FINAL_TWISTS.length && FINAL_TWISTS.every((twist) => all.includes(twist));
  const violations: InvariantViolation[] = game === null ? [] : [...checkGame(game)];

  if (!isExact) {
    violations.push(
      violation('FINAL_TWISTS_UNACCOUNTED', `Подвохи вечера: ${all.join(', ') || 'нет ни одного'}`),
    );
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
