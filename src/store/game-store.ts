import { create } from 'zustand';

import {
  CLASSIC_PACK,
  GameConfig,
  TEAM_NAME_LISTS,
  advanceIfExpired,
  advanceTurn,
  applyGameToSession,
  applyTurnResult,
  assertNoViolations,
  buyCurse as buyCurseInShop,
  buyExtraTrap as buyExtraTrapInShop,
  checkGame,
  collectBombWords,
  createCurseDecks,
  createGame,
  createTurn,
  disarmBombWord,
  discardCurse,
  explainerFor,
  finalChooser,
  finishGame,
  finishIfExpired,
  allowedDifficulties,
  createPlayers,
  movePlayer as movePlayerInList,
  guessWord,
  hitBombWord,
  isFinalRound,
  pickTurnWord,
  playerDisplayName,
  planNextTurn,
  refillCurseOfferSlot,
  registerWrongGuess,
  renamePlayer as renamePlayerInList,
  resetPlayerName as resetPlayerNameInList,
  resolveGame,
  revealTurn,
  revengeWordFor,
  selectTempo as selectTempoInTurn,
  setFinalOrder,
  spinTeamIdentity,
  startTurn,
  timeoutTurn,
  wordPackById,
} from '@/game';
import type {
  ByTeam,
  CurseTier,
  Game,
  GameMode,
  NextTurnPlan,
  Player,
  PurchaseError,
  Session,
  TeamId,
  TeamIdentity,
  Tempo,
  Turn,
  TurnContext,
  TurnInState,
  WordDifficulty,
} from '@/game';
import {
  clearSession,
  getUsedWords,
  loadSession,
  markWordsUsed,
  saveSession,
  loadSettings,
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

const COIN_HEADS = 0.5;

/** §4 п.2, SETUP-02: состав держится в границах правил, а не пожеланий экрана. */
const clampPlayerCount = (count: number): number =>
  Math.min(GameConfig.maxPlayersPerTeam, Math.max(GameConfig.minPlayersPerTeam, count));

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
  teams: ByTeam<TeamIdentity & { players: readonly Player[] }>;
  gameMode: GameMode;
  wordPackId: string;
  /** §4 п.3: сложность слов; null — любая. */
  difficulty: WordDifficulty | null;
  /** §4 п.4: результат монетки; null — ещё не бросали. */
  firstTeam: TeamId | null;
};

export type StartGameResult = 'STARTED' | 'PACK_EXHAUSTED';

/**
 * Меняет размер состава, не трогая вписанные имена (SETUP-07/08): новые
 * игроки получают только следующие номера, имя у них собирается на показ.
 */
const resizePlayers = (players: readonly Player[], count: number): readonly Player[] => {
  if (count <= players.length) return players.slice(0, count);

  const grown = [...players];

  while (grown.length < count) grown.push({ number: grown.length + 1, customName: null });

  return grown;
};

const newDraftTeam = (identity: TeamIdentity): SetupDraft['teams']['FIRST'] => ({
  ...identity,
  players: createPlayers(GameConfig.minPlayersPerTeam),
});

/**
 * §14, WORDS-01: слово для хода и пометка его использованным. Слово-реванш
 * фильтр использованных обходит (WORDS-02) — это единственное повторение.
 * null — набор исчерпан (WORDS-04) или набора нет.
 */
const takeWord = async (
  wordPackId: string,
  revengeWord: string | null,
  difficulties: readonly WordDifficulty[],
): Promise<string | null> => {
  const pack = wordPackById(wordPackId);

  if (pack === null) return null;

  const usedWords = await getUsedWords(wordPackId);
  const pick = pickTurnWord({ pack, usedWords, random, revengeWord, difficulties });

  if (!pick.isAvailable) return null;

  await markWordsUsed(wordPackId, [pick.word]);

  return pick.word;
};

export type GameStore = {
  /** null — вечер ещё не начинали (первый запуск или «Новый вечер»). */
  session: Session | null;
  /** false, пока снимок не прочитан: до этого главный экран не знает, что показывать. */
  isRestored: boolean;
  /** §14.1: куплено ли дополнение `unlockAll`; до восстановления — false. */
  isAddonUnlocked: boolean;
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
  /** SETUP-07: вернуть имя по умолчанию — «Барсук 2» вместо вписанного. */
  resetPlayerName: (team: TeamId, number: number) => void;
  /** SETUP-12: перестановка игроков; номера раздаются заново по порядку. */
  movePlayer: (team: TeamId, from: number, to: number) => void;
  /** SETUP-08: ручной ввод; пустое имя отклоняется. */
  renamePlayer: (team: TeamId, number: number, name: string) => void;
  /** §3.1: режим выбирается на вечер и запоминается как значение по умолчанию. */
  setGameMode: (gameMode: GameMode) => void;
  setWordPack: (wordPackId: string) => void;
  /** §4 п.3: сложность слов набора; null — любая. */
  setDifficulty: (difficulty: WordDifficulty | null) => void;
  /** SETUP-04: монетка определяет, кто ходит первым. */
  flipCoin: () => void;
  /** SETUP-04: забыть результат жребия; режим, набор и сложность остаются. */
  resetCoin: () => void;
  /** SETUP-01: создать вечер и партию с первым ходом. */
  startGame: () => Promise<StartGameResult>;

  /** §10 п.1: кто выбирает порядок финала; null — выбор не нужен. */
  finalChooserTeam: TeamId | null;

  /** §6: раскрытие шторки текущего экрана (TRAP-08, EXPL-01, JUDGE-01). */
  reveal: () => void;
  /** §6 экран 1: поля ловушек; пустые отбрасываются (TRAP-03). */
  setBombWords: (fields: readonly string[]) => void;
  /** §15: переход «дальше» по цепочке состояний хода. */
  advance: () => void;
  /** §6: истёкший дедлайн ведёт ход дальше сам (TRAP-03, EXPL-04, JUDGE-06). */
  expireIfDue: () => void;
  /** §9, SHOP-04/05: покупка усложнения; null — куплено, иначе причина отказа. */
  buyCurse: (tier: CurseTier, letters?: readonly string[]) => PurchaseError | null;
  /** §9, SHOP-08: докупка поля ловушки. */
  buyExtraTrap: () => PurchaseError | null;
  /** §6 экран 2: выбор темпа (со 2-го раунда). */
  chooseTempo: (tempo: Tempo) => void;
  /** §6 экран 2, EXPL-05: разминирование. */
  disarm: () => PurchaseError | null;
  /** §6 экран 3: «Старт» — пошёл таймер темпа. */
  beginTurn: () => void;
  /** §6 экран 3: судья коснулся ловушки. */
  hitBomb: (bombWord: string) => void;
  /** §9, JUDGE-07: неверная попытка при усложнении «Три попытки». */
  registerMiss: () => void;
  guessed: () => void;
  timedOut: () => void;
  /** §6 экран 4: «Следующий ход» — начисления доходят до балансов. */
  nextTurn: () => Promise<NextStep>;
  /** §10 п.1: отстающая команда выбрала, кто объясняет в финале первым. */
  chooseFinalOrder: (explainingFirst: TeamId) => Promise<NextStep>;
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

  /** Изменение текущего хода: null означает «действие сейчас неприменимо». */
  const patchTurn = (
    patch: (turn: Turn, session: Session) => { session: Session; turn: Turn } | null,
  ): void => {
    const { session, commit } = get();
    const game = session?.game ?? null;
    const turn = game?.currentTurn ?? null;

    if (session === null || game === null || turn === null) return;

    const next = patch(turn, session);

    if (next === null) return;

    commit({ ...next.session, game: { ...game, currentTurn: next.turn } });
  };

  /** События идущего хода: подрыв, угадали, промах, время вышло (§6 экран 3). */
  const patchRunningTurn = (
    patch: (turn: TurnInState<'RUNNING'>, session: Session, game: Game) => Turn,
  ): void => {
    const { session, commit } = get();
    const game = session?.game ?? null;
    const turn = game?.currentTurn ?? null;

    if (session === null || game === null || turn === null || turn.state !== 'RUNNING') return;

    commit({ ...session, game: { ...game, currentTurn: patch(turn, session, game) } });
  };

  /**
   * Что происходит после хода: следующий ход, выбор порядка финала (§10 п.1),
   * блиц при ничьей (§11) или конец партии.
   */
  const continueAfter = async (session: Session, game: Game): Promise<NextStep> => {
    const { commit } = get();

    if (game.round > GameConfig.roundsTotal) {
      const result = resolveGame(game);

      if (result === null) {
        commit({ ...session, game: { ...game, stage: 'BLITZ' } });

        return 'BLITZ';
      }

      commit(applyGameToSession(session, finishGame(game, result)));

      return 'FINISHED';
    }

    if (isFinalRound(game.round) && game.finalFirstTeam === null) {
      set({ finalChooserTeam: finalChooser(game, random) });
      commit({ ...session, game: { ...game, stage: 'FINAL' } });

      return 'FINAL_CHOICE';
    }

    const plan = planNextTurn(game, session.teams);

    if (plan === null) return 'PACK_EXHAUSTED';

    const revengeWord = revengeFor(game, plan);
    const targetWord = await takeWord(
      session.wordPackId,
      revengeWord,
      allowedDifficulties(session.difficulty, get().isAddonUnlocked),
    );

    if (targetWord === null) return 'PACK_EXHAUSTED';

    commit({
      ...session,
      game: {
        ...game,
        currentTurn: createTurn({
          round: plan.round,
          explainingTeam: plan.explainingTeam,
          trappingTeam: plan.trappingTeam,
          explainer: plan.explainer,
          targetWord,
          isRevengeWord: revengeWord !== null && targetWord === revengeWord,
        }),
      },
    });

    return 'NEXT_TURN';
  };

  return {
    session: null,
    isRestored: false,
    isAddonUnlocked: false,
    setup: null,
    finalChooserTeam: null,

    restore: async () => {
      const [restored, settings] = await Promise.all([loadSession(), loadSettings()]);

      set({ session: restored, isRestored: true, isAddonUnlocked: settings.isAddonUnlocked });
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
      const first = newDraftTeam(spinTeamIdentity(TEAM_NAME_LISTS, random));
      const second = newDraftTeam(
        spinTeamIdentity(TEAM_NAME_LISTS, random, {
          adjectives: [first.adjectiveId],
          nouns: [first.nounId],
        }),
      );

      set({
        setup: {
          teams: {
            FIRST: first,
            SECOND: second,
          },
          gameMode: GameConfig.gameMode,
          wordPackId: CLASSIC_PACK.id,
          difficulty: null,
          firstTeam: null,
        },
      });
    },

    cancelSetup: () => set({ setup: null }),

    respinTeamName: (team) =>
      patchSetup((draft) => {
        const other = draft.teams[team === 'FIRST' ? 'SECOND' : 'FIRST'];
        // Имена игроков нигде не записаны: сменится зверь — сменятся и они.
        const identity = spinTeamIdentity(TEAM_NAME_LISTS, random, {
          adjectives: [other.adjectiveId],
          nouns: [other.nounId],
        });

        return {
          ...draft,
          teams: {
            ...draft.teams,
            [team]: { ...draft.teams[team], ...identity },
          },
        };
      }),

    setPlayerCount: (team, count) =>
      patchTeam(team, (draftTeam) => ({
        ...draftTeam,
        players: resizePlayers(draftTeam.players, clampPlayerCount(count)),
      })),

    movePlayer: (team, from, to) =>
      patchTeam(team, (draftTeam) => ({
        ...draftTeam,
        players: movePlayerInList(draftTeam.players, from, to),
      })),

    resetPlayerName: (team, number) =>
      patchTeam(team, (draftTeam) => ({
        ...draftTeam,
        players: resetPlayerNameInList(draftTeam.players, number),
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

    setDifficulty: (difficulty) => patchSetup((draft) => ({ ...draft, difficulty })),

    flipCoin: () =>
      patchSetup((draft) => ({
        ...draft,
        firstTeam: random() < COIN_HEADS ? 'FIRST' : 'SECOND',
      })),

    resetCoin: () => patchSetup((draft) => ({ ...draft, firstTeam: null })),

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
      const targetWord = await takeWord(
        setup.wordPackId,
        null,
        allowedDifficulties(setup.difficulty, get().isAddonUnlocked),
      );

      if (plan === null || targetWord === null) return 'PACK_EXHAUSTED';

      commit({
        teams,
        gameMode: setup.gameMode,
        wordPackId: setup.wordPackId,
        difficulty: setup.difficulty,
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

    reveal: () =>
      patchTurn((turn, session) => {
        if (
          turn.state !== 'TRAP_SETUP' &&
          turn.state !== 'EXPLAINER_SETUP' &&
          turn.state !== 'JUDGE_SETUP'
        ) {
          return null;
        }

        return { session, turn: revealTurn(turn, now()) };
      }),

    setBombWords: (fields) =>
      patchTurn((turn, session) => {
        if (turn.state !== 'TRAP_SETUP') return null;

        return { session, turn: { ...turn, bombWords: collectBombWords(fields) } };
      }),

    advance: () =>
      patchTurn((turn, session) => {
        if (turn.state === 'JUDGE_SETUP' || turn.state === 'RUNNING' || turn.state === 'RESULT') {
          return null;
        }

        return { session, turn: advanceTurn(turn) };
      }),

    expireIfDue: () =>
      patchTurn((turn, session) => {
        if (turn.state === 'TRAP_SETUP' || turn.state === 'EXPLAINER_SETUP') {
          return { session, turn: advanceIfExpired(turn, session.gameMode, now()) };
        }

        if (turn.state !== 'RUNNING') return null;

        const game = session.game;

        if (game === null) return null;

        return {
          session,
          turn: finishIfExpired(turn, contextFor(session, game, turn), now()).turn,
        };
      }),

    buyCurse: (tier, letters = []) => {
      const { session, commit } = get();
      const game = session?.game ?? null;
      const turn = game?.currentTurn ?? null;

      if (session === null || game === null || turn === null) return 'LOCKED_UNTIL_ROUND';

      const trapping = game.teamStates[turn.trappingTeam];
      const purchase = buyCurseInShop({
        curse: trapping.curseOffer[tier],
        letters,
        balance: trapping.balance,
        round: turn.round,
        hasBoughtCurse: turn.activeCurse !== null,
      });

      if (!purchase.isAllowed) return purchase.error;

      // §9: купленная карта уходит в отработанные, слот получает новую.
      const discarded = discardCurse(session.curseDecks[tier], trapping.curseOffer[tier].id);
      const refilled = refillCurseOfferSlot(
        trapping.curseOffer,
        { ...session.curseDecks, [tier]: discarded },
        tier,
        random,
      );

      commit({
        ...session,
        curseDecks: refilled.decks,
        game: {
          ...game,
          currentTurn: { ...turn, activeCurse: purchase.purchase.activeCurse },
          teamStates: {
            ...game.teamStates,
            [turn.trappingTeam]: {
              ...trapping,
              balance: purchase.purchase.balanceAfter,
              curseOffer: refilled.offer,
            },
          },
        },
      });

      return null;
    },

    buyExtraTrap: () => {
      const { session, commit } = get();
      const game = session?.game ?? null;
      const turn = game?.currentTurn ?? null;

      if (session === null || game === null || turn === null) return 'LOCKED_UNTIL_ROUND';

      const trapping = game.teamStates[turn.trappingTeam];
      const purchase = buyExtraTrapInShop({
        balance: trapping.balance,
        extraTraps: turn.extraTraps,
        round: turn.round,
      });

      if (!purchase.isAllowed) return purchase.error;

      commit({
        ...session,
        game: {
          ...game,
          currentTurn: { ...turn, extraTraps: turn.extraTraps + 1 },
          teamStates: {
            ...game.teamStates,
            [turn.trappingTeam]: { ...trapping, balance: purchase.purchase.balanceAfter },
          },
        },
      });

      return null;
    },

    chooseTempo: (tempo) =>
      patchTurn((turn, session) => {
        if (turn.state !== 'EXPLAINER_SETUP') return null;

        return { session, turn: selectTempoInTurn(turn, tempo) };
      }),

    disarm: () => {
      const { session, commit } = get();
      const game = session?.game ?? null;
      const turn = game?.currentTurn ?? null;

      if (session === null || game === null || turn === null || turn.state !== 'EXPLAINER_SETUP') {
        return 'LOCKED_UNTIL_ROUND';
      }

      const explaining = game.teamStates[turn.explainingTeam];
      const result = disarmBombWord(turn, explaining.balance, random);

      if (!result.isAllowed) return result.error;

      commit({
        ...session,
        game: {
          ...game,
          currentTurn: result.turn,
          teamStates: {
            ...game.teamStates,
            [turn.explainingTeam]: { ...explaining, balance: result.purchase.balanceAfter },
          },
        },
      });

      return null;
    },

    beginTurn: () =>
      patchTurn((turn, session) => {
        if (turn.state !== 'JUDGE_SETUP') return null;

        return { session, turn: startTurn(turn, now()) };
      }),

    hitBomb: (bombWord) =>
      patchRunningTurn(
        (turn, session, game) => hitBombWord(turn, bombWord, contextFor(session, game, turn)).turn,
      ),

    registerMiss: () =>
      patchRunningTurn(
        (turn, session, game) => registerWrongGuess(turn, contextFor(session, game, turn)).turn,
      ),

    guessed: () =>
      patchRunningTurn(
        (turn, session, game) => guessWord(turn, contextFor(session, game, turn)).turn,
      ),

    timedOut: () =>
      patchRunningTurn(
        (turn, session, game) => timeoutTurn(turn, contextFor(session, game, turn)).turn,
      ),

    nextTurn: async () => {
      const { session } = get();
      const game = session?.game ?? null;
      const turn = game?.currentTurn ?? null;

      if (session === null || game === null || turn === null || turn.state !== 'RESULT') {
        return 'PACK_EXHAUSTED';
      }

      // §8: именно здесь начисления доходят до балансов — до этого экран итогов
      // показывает анимацию «было → стало».
      return continueAfter(session, applyTurnResult(game, turn));
    },

    chooseFinalOrder: async (explainingFirst) => {
      const { session } = get();
      const game = session?.game ?? null;

      if (session === null || game === null) return 'PACK_EXHAUSTED';

      return continueAfter(session, setFinalOrder(game, explainingFirst));
    },
  };
});

/** §4: «Объясняет №2 · Аня» — номер и имя показываются вместе (SETUP-09). */
export const explainerLabel = (session: Session, team: TeamId): string => {
  const teamState = session.game?.teamStates[team];

  if (teamState === undefined) return '';

  const number = explainerFor(session.teams[team], teamState);
  const player = session.teams[team].players.find((item) => item.number === number);

  if (player === undefined) return '';

  return `№${player.number} · ${playerDisplayName(TEAM_NAME_LISTS, session.teams[team].nounId, player)}`;
};

// ─── Действия хода (§6, §15) ─────────────────────────────────────────────

/**
 * Что делать дальше после итога хода. Возвращается экрану, потому что решение
 * «следующий ход / выбор в финале / блиц / конец партии» определяется
 * правилами (§5, §10, §11), а не навигацией.
 */
export type NextStep = 'NEXT_TURN' | 'FINAL_CHOICE' | 'BLITZ' | 'FINISHED' | 'PACK_EXHAUSTED';

const contextFor = (session: Session, game: Game, turn: Turn): TurnContext => ({
  gameMode: session.gameMode,
  isFinalRound: isFinalRound(turn.round),
  // Баланс не меняется в течение хода, поэтому «на начало хода» — это он и есть.
  explainingBalanceAtStart: game.teamStates[turn.explainingTeam].balance,
});

/** §10 п.4: в финале команда получает слово, на котором раньше провалилась. */
const revengeFor = (game: Game, plan: NextTurnPlan): string | null =>
  plan.isFinalRound ? revengeWordFor(game.teamStates[plan.explainingTeam], random) : null;
