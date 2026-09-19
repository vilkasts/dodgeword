import { create } from 'zustand';

import { assertNoViolations, checkGame } from '@/game';
import type { Session } from '@/game';
import { clearSession, loadSession, saveSession } from '@/storage';

/**
 * Состояние вечера (§14) и единственная граница между чистыми правилами и
 * внешним миром.
 *
 * Здесь — и только здесь — живут настоящие `Math.random()` и `Date.now()`:
 * весь `src/game` принимает их аргументами (ARCHITECTURE §3). Поэтому список
 * мест, где приложение зависит от времени и случая, умещается в один экран.
 *
 * Снимок пишется после **каждого** изменения: альтернатива — сохранять по
 * заранее перечисленным событиям, но цена ошибки в этом перечне ровно та,
 * ради которой снимок и нужен — партия теряется при внезапном убийстве
 * приложения (§14, RESUME-01…03).
 */

/** Инъекция недетерминизма в правила игры. */
export const random = (): number => Math.random();
export const now = (): number => Date.now();

/**
 * Запись в хранилище не влияет на игру: это кэш удобств, и отказ AsyncStorage
 * стоит игроку только кнопки «Продолжить» (ARCHITECTURE §5).
 */
const persist = (session: Session | null): void => {
  const writing = session === null ? clearSession() : saveSession(session);

  void writing.catch(() => undefined);
};

/** §12: в dev нарушение инварианта должно падать громко и сразу. */
const assertRulesHold = (session: Session): void => {
  if (!__DEV__ || session.game === null) return;

  assertNoViolations(checkGame(session.game));
};

export type GameStore = {
  /** null — вечер ещё не начинали (первый запуск или «Новый вечер»). */
  session: Session | null;
  /** false, пока снимок не прочитан: до этого главный экран не знает, что показывать. */
  isRestored: boolean;

  /** Чтение снимка при старте приложения (LAUNCH-01…03). */
  restore: () => Promise<void>;
  /** Запись нового состояния вечера: проверка инвариантов + снимок. */
  commit: (session: Session) => void;
  /** LAUNCH-04: «Новая игра» поверх недоигранной — партия отбрасывается, вечер цел. */
  discardGame: () => void;
  /** EVENING-02: «Новый вечер» — имена, команды и счёт сбрасываются (§14). */
  endSession: () => void;
};

export const useGameStore = create<GameStore>((set, get) => ({
  session: null,
  isRestored: false,

  restore: async () => {
    const restored = await loadSession();

    set({ session: restored, isRestored: true });
  },

  commit: (session) => {
    assertRulesHold(session);
    set({ session });
    persist(session);
  },

  discardGame: () => {
    const { session, commit } = get();

    if (session === null) return;

    commit({ ...session, game: null });
  },

  endSession: () => {
    set({ session: null });
    persist(null);
  },
}));
