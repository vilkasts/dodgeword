/**
 * Автомат хода (§15): состояния, переходы, шторки и дедлайны.
 *
 * Время приходит аргументом `now` (мс, как Date.now) — автомат его не
 * спрашивает. Дедлайны **вычисляются** из `revealedAt`, а не хранятся:
 * при восстановлении партии из снимка пересчитывать нечего, и сворачивание
 * приложения перестаёт быть особым случаем (§6, JUDGE-08).
 */

import { GameConfig } from './config';
import type { GameMode, Turn, TurnInState } from './types';

const MS_IN_SECOND = 1000;

/** Состояния, из которых ведёт простой переход «дальше» (§15). */
type AdvanceableState =
  'SHOP' | 'TRAP_SETUP' | 'HANDOVER_TO_EXPLAINER' | 'EXPLAINER_SETUP' | 'HANDOVER_TO_JUDGE';

/** Состояния со шторкой: у них есть свой `revealedAt` (§2 RevealGate). */
type GatedState = 'TRAP_SETUP' | 'EXPLAINER_SETUP' | 'JUDGE_SETUP';

export type CreateTurnInput = {
  round: number;
  explainingTeam: Turn['explainingTeam'];
  trappingTeam: Turn['trappingTeam'];
  explainer: number;
  targetWord: string;
  /** §10 п.4: слово-реванш финала. */
  isRevengeWord: boolean;
};

/** Общие поля хода — выбираются явно, чтобы переходы не тащили лишнего. */
const turnCore = (turn: Turn): Omit<TurnInState<'SHOP'>, 'state'> => ({
  round: turn.round,
  explainingTeam: turn.explainingTeam,
  trappingTeam: turn.trappingTeam,
  explainer: turn.explainer,
  targetWord: turn.targetWord,
  isRevengeWord: turn.isRevengeWord,
  extraTraps: turn.extraTraps,
  activeCurse: turn.activeCurse,
});

/**
 * §5, §15: ход начинается с магазина, а до 3-го раунда магазина нет —
 * тогда сразу экран ловушек.
 */
export const createTurn = ({
  round,
  explainingTeam,
  trappingTeam,
  explainer,
  targetWord,
  isRevengeWord,
}: CreateTurnInput): Turn => {
  const core = {
    round,
    explainingTeam,
    trappingTeam,
    explainer,
    targetWord,
    isRevengeWord,
    extraTraps: 0,
    activeCurse: null,
  };

  if (round >= GameConfig.unlocksAtRound.shop) return { ...core, state: 'SHOP' };

  return { ...core, state: 'TRAP_SETUP', revealedAt: null, bombWords: [] };
};

/**
 * Переход «дальше» по цепочке §15. Состояния, которые завершаются событием
 * («Старт», подрыв, угадали), сюда не принимаются — их ведёт 2.6.3.
 */
export const advanceTurn = (turn: TurnInState<AdvanceableState>): Turn => {
  const core = turnCore(turn);

  if (turn.state === 'SHOP') {
    return { ...core, state: 'TRAP_SETUP', revealedAt: null, bombWords: [] };
  }

  if (turn.state === 'TRAP_SETUP') {
    // §6: незаполненные поля просто не дают ловушек — это проблема команды A.
    return { ...core, state: 'HANDOVER_TO_EXPLAINER', bombWords: turn.bombWords };
  }

  if (turn.state === 'HANDOVER_TO_EXPLAINER') {
    return {
      ...core,
      state: 'EXPLAINER_SETUP',
      bombWords: turn.bombWords,
      revealedAt: null,
      tempo: null,
      disarmedBombWord: null,
    };
  }

  if (turn.state === 'EXPLAINER_SETUP') {
    return {
      ...core,
      state: 'HANDOVER_TO_JUDGE',
      bombWords: turn.bombWords,
      // §6: не выбранный темп фиксируется как NORMAL.
      tempo: turn.tempo ?? 'NORMAL',
      disarmedBombWord: turn.disarmedBombWord,
    };
  }

  return {
    ...core,
    state: 'JUDGE_SETUP',
    bombWords: turn.bombWords,
    tempo: turn.tempo,
    disarmedBombWord: turn.disarmedBombWord,
    revealedAt: null,
  };
};

/**
 * §6, INV-09: раскрытие шторки. Повторное касание отметку не сдвигает —
 * иначе таймер можно было бы перезапускать, коснувшись экрана ещё раз.
 */
export const revealTurn = (turn: TurnInState<GatedState>, now: number): Turn => {
  if (turn.revealedAt !== null) return turn;

  return { ...turn, revealedAt: now };
};

/**
 * Момент истечения таймера текущего состояния или null, если таймера нет:
 * шторка не раскрыта, режим без таймера ловушек, или состояние без таймера
 * вовсе (заслонки и магазин).
 */
export const turnDeadlineAt = (turn: Turn, gameMode: GameMode): number | null => {
  if (turn.state === 'TRAP_SETUP') {
    // §3.1: таймер ловушек есть только в HARDCORE.
    if (!GameConfig.modes[gameMode].hasTrapSetupTimer) return null;
    if (turn.revealedAt === null) return null;

    return turn.revealedAt + GameConfig.trapSetupDurationSec * MS_IN_SECOND;
  }

  if (turn.state === 'EXPLAINER_SETUP') {
    // §6: таймер подготовки действует во всех режимах.
    if (turn.revealedAt === null) return null;

    return turn.revealedAt + GameConfig.explainerSetupDurationSec * MS_IN_SECOND;
  }

  if (turn.state === 'RUNNING') {
    return turn.startedAt + GameConfig.tempo[turn.tempo].durationSec * MS_IN_SECOND;
  }

  return null;
};

/** Остаток в миллисекундах, не меньше нуля; null — таймера нет. */
export const remainingMs = (turn: Turn, gameMode: GameMode, now: number): number | null => {
  const deadlineAt = turnDeadlineAt(turn, gameMode);

  if (deadlineAt === null) return null;

  return Math.max(0, deadlineAt - now);
};

/** Истёк ли таймер состояния к моменту `now` (false, если таймера нет). */
export const isExpired = (turn: Turn, gameMode: GameMode, now: number): boolean => {
  const deadlineAt = turnDeadlineAt(turn, gameMode);

  return deadlineAt !== null && now >= deadlineAt;
};
