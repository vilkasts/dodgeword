import { create } from 'zustand';

import {
  CLASSIC_PACK,
  GameConfig,
  PLAYER_NAMES,
  TEAM_NAME_LISTS,
  assertNoViolations,
  checkGame,
  createCurseDecks,
  createGame,
  createTurn,
  explainerFor,
  pickTurnWord,
  planNextTurn,
  randomPlayerName,
  renamePlayer as renamePlayerInList,
  rerollPlayerName as rerollPlayerNameInList,
  spinDistinctTeamName,
  spinTeamName,
  wordPackById,
} from '@/game';
import type { ByTeam, GameMode, Player, Session, TeamId } from '@/game';
import {
  clearSession,
  getUsedWords,
  loadSession,
  markWordsUsed,
  saveSession,
  updateSettings,
} from '@/storage';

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

/** §4 п.2: меньше двух игроков в команде не бывает (SETUP-02). */
export const MIN_PLAYERS_PER_TEAM = 2;

const COIN_HEADS = 0.5;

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

// ─── Подготовка партии (§4) ──────────────────────────────────────────────

/**
 * Черновик подготовки. Тип `Session` требует обе команды, колоды и счёт сразу,
 * поэтому вечер не собирается по кусочкам: экраны наполняют черновик, и он
 * превращается в вечер одним движением на «Начать» (SETUP-01).
 */
export type SetupDraft = {
  teams: ByTeam<{ name: string; players: readonly Player[] }>;
  gameMode: GameMode;
  wordPackId: string;
  /** §4 п.4: результат монетки; null — ещё не бросали. */
  firstTeam: TeamId | null;
};

export type StartGameResult = 'STARTED' | 'PACK_EXHAUSTED';

const takenNames = (players: readonly Player[]): readonly string[] =>
  players.map((player) => player.name);

/** Меняет размер состава, не трогая уже введённые имена (SETUP-07/08). */
const resizePlayers = (players: readonly Player[], count: number): readonly Player[] => {
  if (count <= players.length) return players.slice(0, count);

  const grown = [...players];

  while (grown.length < count) {
    grown.push({
      number: grown.length + 1,
      name: randomPlayerName(PLAYER_NAMES, random, takenNames(grown)),
    });
  }

  return grown;
};

const newDraftTeam = (name: string): SetupDraft['teams']['FIRST'] => ({
  name,
  players: resizePlayers([], MIN_PLAYERS_PER_TEAM),
});

/**
 * §14, WORDS-01: слово для хода и пометка его использованным. Слово-реванш
 * фильтр использованных обходит (WORDS-02) — это единственное повторение.
 * null — набор исчерпан (WORDS-04) или набора нет.
 */
const takeWord = async (wordPackId: string, revengeWord: string | null): Promise<string | null> => {
  const pack = wordPackById(wordPackId);

  if (pack === null) return null;

  const usedWords = await getUsedWords(wordPackId);
  const pick = pickTurnWord({ pack, usedWords, random, revengeWord });

  if (!pick.isAvailable) return null;

  await markWordsUsed(wordPackId, [pick.word]);

  return pick.word;
};

export type GameStore = {
  /** null — вечер ещё не начинали (первый запуск или «Новый вечер»). */
  session: Session | null;
  /** false, пока снимок не прочитан: до этого главный экран не знает, что показывать. */
  isRestored: boolean;
  /** null — подготовка не идёт. */
  setup: SetupDraft | null;

  /** Чтение снимка при старте приложения (LAUNCH-01…03). */
  restore: () => Promise<void>;
  /** Запись нового состояния вечера: проверка инвариантов + снимок. */
  commit: (session: Session) => void;
  /** LAUNCH-04: «Новая игра» поверх недоигранной — партия отбрасывается, вечер цел. */
  discardGame: () => void;
  /** EVENING-02: «Новый вечер» — имена, команды и счёт сбрасываются (§14). */
  endSession: () => void;

  /** SETUP-01: начало подготовки — обе команды уже с названиями и составами. */
  startSetup: () => void;
  cancelSetup: () => void;
  /** SETUP-05/06: перекрут барабанов; название второй команды не повторит первое. */
  respinTeamName: (team: TeamId) => void;
  /** SETUP-02: степпер состава, минимум два игрока. */
  setPlayerCount: (team: TeamId, count: number) => void;
  /** SETUP-07: кубик меняет только имя, номер остаётся. */
  rerollPlayer: (team: TeamId, number: number) => void;
  /** SETUP-08: ручной ввод; пустое имя отклоняется. */
  renamePlayer: (team: TeamId, number: number, name: string) => void;
  /** §3.1: режим выбирается на вечер и запоминается как значение по умолчанию. */
  setGameMode: (gameMode: GameMode) => void;
  setWordPack: (wordPackId: string) => void;
  /** SETUP-04: монетка определяет, кто ходит первым. */
  flipCoin: () => void;
  /** SETUP-01: создать вечер и партию с первым ходом. */
  startGame: () => Promise<StartGameResult>;
};

export const useGameStore = create<GameStore>((set, get) => {
  /** Черновик меняется только так: одно место, где он не может стать null незаметно. */
  const patchSetup = (patch: (draft: SetupDraft) => SetupDraft): void => {
    const { setup } = get();

    if (setup === null) return;

    set({ setup: patch(setup) });
  };

  const patchTeam = (
    team: TeamId,
    patch: (draftTeam: SetupDraft['teams']['FIRST']) => SetupDraft['teams']['FIRST'],
  ): void =>
    patchSetup((draft) => ({
      ...draft,
      teams: { ...draft.teams, [team]: patch(draft.teams[team]) },
    }));

  return {
    session: null,
    isRestored: false,
    setup: null,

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
      set({ session: null, setup: null });
      persist(null);
    },

    startSetup: () => {
      const firstName = spinTeamName(TEAM_NAME_LISTS, random);

      set({
        setup: {
          teams: {
            FIRST: newDraftTeam(firstName),
            SECOND: newDraftTeam(spinDistinctTeamName(TEAM_NAME_LISTS, random, firstName)),
          },
          gameMode: GameConfig.gameMode,
          wordPackId: CLASSIC_PACK.id,
          firstTeam: null,
        },
      });
    },

    cancelSetup: () => set({ setup: null }),

    respinTeamName: (team) =>
      patchSetup((draft) => {
        const otherName = draft.teams[team === 'FIRST' ? 'SECOND' : 'FIRST'].name;

        return {
          ...draft,
          teams: {
            ...draft.teams,
            [team]: {
              ...draft.teams[team],
              name: spinDistinctTeamName(TEAM_NAME_LISTS, random, otherName),
            },
          },
        };
      }),

    setPlayerCount: (team, count) =>
      patchTeam(team, (draftTeam) => ({
        ...draftTeam,
        players: resizePlayers(draftTeam.players, Math.max(MIN_PLAYERS_PER_TEAM, count)),
      })),

    rerollPlayer: (team, number) =>
      patchTeam(team, (draftTeam) => ({
        ...draftTeam,
        players: rerollPlayerNameInList(draftTeam.players, number, PLAYER_NAMES, random),
      })),

    renamePlayer: (team, number, name) =>
      patchTeam(team, (draftTeam) => ({
        ...draftTeam,
        players: renamePlayerInList(draftTeam.players, number, name),
      })),

    setGameMode: (gameMode) => {
      patchSetup((draft) => ({ ...draft, gameMode }));
      // §3.1: выбранный режим становится предложением по умолчанию в следующий раз.
      void updateSettings({ gameMode }).catch(() => undefined);
    },

    setWordPack: (wordPackId) => patchSetup((draft) => ({ ...draft, wordPackId })),

    flipCoin: () =>
      patchSetup((draft) => ({
        ...draft,
        firstTeam: random() < COIN_HEADS ? 'FIRST' : 'SECOND',
      })),

    startGame: async () => {
      const { setup, commit } = get();

      if (setup === null) return 'PACK_EXHAUSTED';

      // Монетку могли не бросить — правила требуют определённости (§4 п.4).
      const firstTeam = setup.firstTeam ?? (random() < COIN_HEADS ? 'FIRST' : 'SECOND');
      const teams: ByTeam<Session['teams']['FIRST']> = {
        FIRST: { id: 'FIRST', ...setup.teams.FIRST },
        SECOND: { id: 'SECOND', ...setup.teams.SECOND },
      };

      const { game, decks } = createGame({
        gameMode: setup.gameMode,
        wordPackId: setup.wordPackId,
        firstTeam,
        decks: createCurseDecks(random),
        random,
      });

      const plan = planNextTurn(game, teams);
      const targetWord = await takeWord(setup.wordPackId, null);

      if (plan === null || targetWord === null) return 'PACK_EXHAUSTED';

      commit({
        teams,
        gameMode: setup.gameMode,
        wordPackId: setup.wordPackId,
        wins: { FIRST: 0, SECOND: 0 },
        curseDecks: decks,
        game: {
          ...game,
          currentTurn: createTurn({
            round: plan.round,
            explainingTeam: plan.explainingTeam,
            trappingTeam: plan.trappingTeam,
            explainer: plan.explainer,
            targetWord,
            isRevengeWord: false,
          }),
        },
      });

      set({ setup: null });

      return 'STARTED';
    },
  };
});

/** §4: «Объясняет №2 · Аня» — номер и имя показываются вместе (SETUP-09). */
export const explainerLabel = (session: Session, team: TeamId): string => {
  const teamState = session.game?.teamStates[team];

  if (teamState === undefined) return '';

  const number = explainerFor(session.teams[team], teamState);
  const player = session.teams[team].players.find((item) => item.number === number);

  return player === undefined ? '' : `№${player.number} · ${player.name}`;
};
