import { create } from 'zustand';

import {
  CLASSIC_PACK_ID,
  EMPTY_EVENING_STATS,
  GameConfig,
  TEAM_ADJECTIVE_IDS,
  TEAM_NOUN_IDS,
  advanceIfExpired,
  advanceTurn,
  abandonGame,
  applyGameToSession,
  canSkipBlitz,
  skipBlitz,
  applyTurnResult,
  assertNoViolations,
  checkoutShopCart,
  coinFlip,
  correctTurnResult,
  checkSession,
  collectBombWords,
  createFinalTwistDeck,
  createPrankDecks,
  createGame,
  createTurn,
  disarmBombWord,
  explainerFor,
  finishGame,
  finishIfExpired,
  allowedDifficulties,
  createPlayers,
  movePlayer as movePlayerInList,
  guessWord,
  markWrongAnswer,
  hitBombWord,
  nextStage,
  openFinal,
  openBlitzSeries,
  prepareBlitzTurn,
  isBlitzTurnOver,
  isLastBlitzWord,
  beginBlitzTurn as beginBlitz,
  resolveBlitzWord as resolveBlitz,
  finishBlitzTurn as finishBlitz,
  pickWord,
  playerDisplayName,
  planNextTurn,
  renamePlayer as renamePlayerInList,
  resetPlayerName as resetPlayerNameInList,
  pauseGame,
  resumeGame,
  revealTurn,
  selectTempo as selectTempoInTurn,
  spinTeamIdentity,
  startTurn,
  timeoutTurn,
  turnContext,
  wordPackById,
  wordPacksFor,
} from '@/game';
import type {
  ByTeam,
  CorrectionError,
  Game,
  GameMode,
  Player,
  PurchaseError,
  ResultCorrection,
  Session,
  ShopCart,
  Team,
  TeamId,
  PackLanguage,
  TeamIdentity,
  TeamNameLists,
  Tempo,
  Turn,
  TurnInState,
  WordDifficulty,
} from '@/game';
import {
  clearSession,
  getUsedWords,
  loadSession,
  markWordsUsed,
  resetUsedWords,
  saveSession,
  loadSettings,
  updateSettings,
} from '@/storage';
import type { AppLanguage } from '@/storage';

// Тип языка переэкспортируется: экраны ходят в store, а не в слой хранения.
export type { AppLanguage };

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

/** До первого сообщения от слоя приложения — язык-запасной, как и у i18n. */
const FALLBACK_PACK_LANGUAGE: PackLanguage = 'en';

/**
 * Идентификаторы для жребия названий: они общие для всех языков, поэтому
 * store обходится без языка вовсе (§4 п.1, ARCHITECTURE §3.1).
 */
const TEAM_NAME_IDS = { adjectives: TEAM_ADJECTIVE_IDS, nouns: TEAM_NOUN_IDS };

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
  if (!__DEV__) return;

  // Вечер целиком: партия и учёт карт подвохов (INV-11) — они живут в вечере.
  assertNoViolations(checkSession(session));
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
 * §14, WORDS-01: слово для хода и пометка его использованным. Исключений
 * нет (правила 1.28, WORDS-02 снят): слово не повторяется, пока набор не сброшен.
 * null — набор исчерпан (WORDS-04) или набора нет.
 */
const takeWord = async (
  wordPackId: string,
  language: PackLanguage,
  difficulties: readonly WordDifficulty[],
): Promise<string | null> => {
  const pack = wordPackById(wordPackId, language);

  if (pack === null) return null;

  const usedWords = await getUsedWords(wordPackId, language);
  const pick = pickWord({ pack, usedWords, random, difficulties });

  if (!pick.isAvailable) return null;

  await markWordsUsed(wordPackId, language, [pick.word]);

  return pick.word;
};

/** §11: блиц играется только простыми словами. */
const BLITZ_DIFFICULTIES: readonly WordDifficulty[] = ['SIMPLE'];

/**
 * §11: слова блица тянутся асинхронно (хранилище использованных), и второе
 * касание «Угадали» до прихода слова решило бы то же слово дважды. Пока одно
 * действие блица в пути, следующее отвечает SKIPPED.
 *
 * Блиц через store сверен скриптом на настоящем json-store (7.2.2, 2026-09-25),
 * dev-инварианты включены, партия со входа в финал (мок 7.0.3.5, 9 : 6):
 *   BLITZ-07  финал 11 : 8 → блиц, ход лидеров ждёт «Начали»; блиц 2 и 9 →
 *             13 : 17, победа Сов
 *   BLITZ-06  3 и 6 → 14 : 14 → вторая серия; 5 и 5 → FRIENDSHIP_WIN, +1 обеим
 *   BLITZ-03  двойное «Угадали» — одно в зачёт; после конца хода — SKIPPED
 *   WORDS-04  простые слова кончались дважды — сброс набора и повтор сработали
 */
let isBlitzBusy = false;

export type GameStore = {
  /** null — вечер ещё не начинали (первый запуск или «Новый вечер»). */
  session: Session | null;
  /** false, пока снимок не прочитан: до этого главный экран не знает, что показывать. */
  isRestored: boolean;
  /** §14.1: куплено ли дополнение `unlockAll`; до восстановления — false. */
  isAddonUnlocked: boolean;
  /** Выбранный язык интерфейса; null — берём язык устройства (SETTINGS-01). */
  language: AppLanguage | null;
  /** SETTINGS-02: сколько слов набора уже сыграно; ключ — id набора. */
  usedWordCounts: Readonly<Record<string, number>>;
  /**
   * Язык данных: из него берутся слова и по нему разводятся использованные.
   * Приходит из слоя приложения (`_layout`), потому что превращать локаль
   * i18next в язык данных — не дело store (ARCHITECTURE §3).
   */
  packLanguage: PackLanguage;
  /** null — подготовка не идёт. */
  setup: SetupDraft | null;

  /** Чтение снимка при старте приложения (LAUNCH-01…03). */
  restore: () => Promise<void>;
  /** Запись нового состояния вечера: проверка инвариантов + снимок. */
  commit: (session: Session) => void;
  /** LAUNCH-04: «Новая игра» поверх недоигранной — партия отбрасывается, вечер цел. */
  discardGame: () => void;
  /** EVENING-02: сброс счёта вечера — имена, команды и счёт уходят (§14). */
  endSession: () => void;
  /** SETTINGS-01: выбор языка; применяет его к i18n вызывающий (`_layout`). */
  setLanguage: (language: AppLanguage) => void;
  /** SETTINGS-02: пересчёт счётчиков для экрана настроек. */
  refreshUsedWordCounts: () => Promise<void>;
  /** SETTINGS-02: сброс набора — слова возвращаются в оборот (§14). */
  resetWordPack: (packId: string) => Promise<void>;
  /** Язык данных сменился: дальше слова берутся из набора этого языка. */
  setPackLanguage: (language: PackLanguage) => void;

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
  /**
   * SETUP-08: ручной ввод; пустое имя отклоняется, имя по умолчанию один в
   * один — не ручное. Его собирает экран: слова имён — данные языка (§4).
   */
  renamePlayer: (team: TeamId, number: number, name: string, defaultName: string) => void;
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

  /**
   * Правила 1.23: поставить партию на паузу — часы стоят. Повторная пауза
   * ничего не меняет, поэтому звать можно из любого места, где партию бросают.
   */
  pause: () => void;
  /** Снять паузу: отметки таймеров сдвигаются на её длину (`resumeGame`). */
  resume: () => void;
  /** §6: раскрытие шторки текущего экрана (MINE-08, EXPL-01, JUDGE-01). */
  reveal: () => void;
  /** §6 экран 1: поля мин; пустые отбрасываются (MINE-03). */
  setBombWords: (fields: readonly string[]) => void;
  /** §15: переход «дальше» по цепочке состояний хода. */
  advance: () => void;
  /** §6: истёкший дедлайн ведёт ход дальше сам (MINE-03, EXPL-04, JUDGE-06). */
  expireIfDue: () => void;
  /**
   * §6 экран 0, правила 1.20: оплатить корзину и уйти к минам — одним
   * изменением. null — оплачено (или корзина пуста), иначе причина отказа, и
   * тогда ничего не списано и ход остался в магазине.
   */
  checkoutShop: (cart: ShopCart) => PurchaseError | null;
  /** §6 экран 2: выбор темпа (со 2-го раунда). */
  chooseTempo: (tempo: Tempo) => void;
  /** §6 экран 2, EXPL-05: снять мину с индексом `index` (номер − 1), правила 1.18. */
  disarm: (index: number) => PurchaseError | null;
  /** §6 экран 3: «Старт» — пошёл таймер темпа. */
  beginTurn: () => void;
  /** §6 экран 3: судья коснулся мины. */
  hitBomb: (bombWord: string) => void;
  guessed: () => void;
  /** §6 экран 3, JUDGE-09/10: неверный ответ после «Ответ»; последний заканчивает ход. */
  wrongAnswer: () => void;
  timedOut: () => void;
  /**
   * §6 экран 4, правила 1.24: судьи исправили итог — ход пересчитан по §8 и
   * остаётся на итогах. null — исправлено, иначе причина, и ход не тронут.
   */
  correctResult: (correction: ResultCorrection) => CorrectionError | null;
  /** §6 экран 4: «Следующий ход» — начисления доходят до балансов. */
  nextTurn: () => Promise<NextStep>;
  /** §10 п.1, правила 1.31: «Поехали» на экране входа — первый ход финала. */
  startFinal: () => Promise<NextStep>;
  /**
   * §14, EVENING-01: «Ещё партию» — новая партия того же вечера: команды,
   * счёт побед и вечерние колоды остаются, кто ходит первым — монетка.
   *
   * Сверено скриптом по store (7.3.1, 2026-09-25): три партии одного вечера —
   * победа, победа, «Победила дружба» → счёт 2 : 2 (дружба +1 обеим); команды
   * те же; посреди партии — SKIPPED; 13 пакостей и 4 подвоха учтены после
   * каждой партии; dev-инварианты молчат.
   */
  startNextGame: () => Promise<NextStep>;
  /** §11: «Начали» — пошёл таймер блиц-хода, на экране первое простое слово. */
  startBlitzTurn: () => Promise<NextStep>;
  /** §11, BLITZ-03: «Угадали» (+1) или «Пропустить» (сгорает) — и следующее слово. */
  resolveBlitzWord: (isGuessed: boolean) => Promise<NextStep>;
  /**
   * §11: «Дальше» после блиц-хода — ход следующей команды, новая серия или
   * итог партии. Кончился ли ход, решает экран (`isBlitzTurnOver`).
   */
  finishBlitzTurn: () => Promise<NextStep>;
  /** Правила 1.34, BLITZ-09: закончить партию по счёту до первого хода серии. */
  skipBlitz: () => Promise<NextStep>;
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

    // На паузе ход не принимает событий (§12, правила 1.23): таймер экрана
    // при возврате из фона мог бы успеть сказать «время вышло» раньше, чем
    // пауза снимется, — и ход закончился бы за время, которого не было.
    if (session === null || game === null || turn === null || game.pausedAt !== null) return;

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

    if (
      session === null ||
      game === null ||
      turn === null ||
      turn.state !== 'RUNNING' ||
      game.pausedAt !== null
    ) {
      return;
    }

    commit({ ...session, game: { ...game, currentTurn: patch(turn, session, game) } });
  };

  /**
   * Что происходит после хода: следующий ход, выбор порядка финала (§10 п.1),
   * блиц при ничьей (§11) или конец партии.
   *
   * Если слова кончились, ничего не записывается — ход остаётся на итогах, и
   * после сброса набора тот же переход повторяется без двойного начисления.
   * Сверено одноразовым скриптом на настоящем json-store (прогон 2026-09-23):
   *   WORDS-04  последнее простое слово → партия стартует; «Дальше» без слов
   *             → PACK_EXHAUSTED, ход на итогах, балансы 0 : 0 (и повторно)
   *   WORDS-04  сброс набора → NEXT_TURN, премия за подрыв начислена один раз
   *   —         второе нажатие после перехода → SKIPPED, а не ложное окно
   *   WORDS-04  старт партии с исчерпанным набором → PACK_EXHAUSTED
   */
  /**
   * §5, WORDS-01: первый ход новой партии — слово из набора и ход по плану.
   * null — набор исчерпан (WORDS-04): партия не создаётся, ничего не записано.
   */
  const withFirstTurn = async (
    game: Game,
    teams: Session['teams'],
    wordPackId: string,
    difficulty: Session['difficulty'],
  ): Promise<Game | null> => {
    const plan = planNextTurn(game, teams);
    const targetWord = await takeWord(
      wordPackId,
      get().packLanguage,
      allowedDifficulties(difficulty, get().isAddonUnlocked),
    );

    if (plan === null || targetWord === null) return null;

    return {
      ...game,
      currentTurn: createTurn({
        round: plan.round,
        explainingTeam: plan.explainingTeam,
        miningTeam: plan.miningTeam,
        explainer: plan.explainer,
        gameMode: game.gameMode,
        targetWord,
      }),
    };
  };

  const continueAfter = async (session: Session, game: Game): Promise<NextStep> => {
    const { commit } = get();
    // Та же развилка, по которой экран итогов подписал кнопку (6.7.1).
    const stage = nextStage(game, session.teams);

    if (stage.kind === 'BLITZ') {
      // §11: серия открывается (кто первый — лидеры, поровну монетка) и сразу
      // готовится ход первой команды — экран блица ждёт «Начали».
      const opened = openBlitzSeries({ ...game, stage: 'BLITZ' }, random);

      commit({ ...session, game: prepareBlitzTurn(opened) });

      return 'BLITZ';
    }

    if (stage.kind === 'FINISHED') {
      commit(applyGameToSession(session, finishGame(game, stage.result)));

      return 'FINISHED';
    }

    if (stage.kind === 'FINAL_ENTRY') {
      // §10 п.1 и п.6: вход в финал — стадия FINAL и подвох (FINAL-01/08).
      commit(openFinal(session, game, random));

      return 'FINAL_ENTRY';
    }

    const { plan } = stage;
    const targetWord = await takeWord(
      session.wordPackId,
      get().packLanguage,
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
          miningTeam: plan.miningTeam,
          explainer: plan.explainer,
          gameMode: game.gameMode,
          targetWord,
        }),
      },
    });

    return 'NEXT_TURN';
  };

  return {
    session: null,
    isRestored: false,
    isAddonUnlocked: false,
    language: null,
    usedWordCounts: {},
    packLanguage: FALLBACK_PACK_LANGUAGE,
    setup: null,

    restore: async () => {
      const [restored, settings] = await Promise.all([loadSession(), loadSettings()]);

      set({
        session: restored,
        isRestored: true,
        isAddonUnlocked: settings.isAddonUnlocked,
        language: settings.language,
      });
    },

    commit: (session) => {
      assertRulesHold(session);
      set({ session });
      persist(session);
    },

    discardGame: () => {
      const { session, commit } = get();

      if (session === null) return;

      // Карты брошенной партии возвращаются в колоды вечера (INV-11).
      commit(abandonGame(session));
    },

    refreshUsedWordCounts: async () => {
      const language = get().packLanguage;
      const counts = await Promise.all(
        wordPacksFor(language).map(
          async (pack) => [pack.id, (await getUsedWords(pack.id, language)).size] as const,
        ),
      );

      set({ usedWordCounts: Object.fromEntries(counts) });
    },

    resetWordPack: async (packId) => {
      await resetUsedWords(packId, get().packLanguage);
      // Счётчик перечитывается, а не обнуляется вслепую: так экран показывает
      // то, что действительно лежит в хранилище.
      await get().refreshUsedWordCounts();
    },

    setPackLanguage: (packLanguage) => {
      if (get().packLanguage === packLanguage) return;

      set({ packLanguage });
    },

    setLanguage: (language) => {
      set({ language });
      // Настройки — кеш удобства: не записались, экран всё равно уже переключён.
      void updateSettings({ language }).catch(() => undefined);
    },

    endSession: () => {
      set({ session: null, setup: null });
      persist(null);
    },

    startSetup: () => {
      const { session } = get();

      // EVENING-04: вечер идёт — те же команды и составы (§14: вводятся раз на
      // вечер), подготовка начинается с режима; режим, набор и сложность —
      // прежние, их можно сменить (§3.1). Новые команды — через сброс счёта.
      if (session !== null) {
        const draftOf = ({ adjectiveId, nounId, players }: Team): SetupDraft['teams']['FIRST'] => ({
          adjectiveId,
          nounId,
          players,
        });

        set({
          setup: {
            teams: { FIRST: draftOf(session.teams.FIRST), SECOND: draftOf(session.teams.SECOND) },
            gameMode: session.gameMode,
            wordPackId: session.wordPackId,
            difficulty: session.difficulty,
            firstTeam: null,
          },
        });

        return;
      }

      const first = newDraftTeam(spinTeamIdentity(TEAM_NAME_IDS, random));
      const second = newDraftTeam(
        spinTeamIdentity(TEAM_NAME_IDS, random, {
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
          wordPackId: CLASSIC_PACK_ID,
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
        const identity = spinTeamIdentity(TEAM_NAME_IDS, random, {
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

    renamePlayer: (team, number, name, defaultName) =>
      patchTeam(team, (draftTeam) => ({
        ...draftTeam,
        players: renamePlayerInList(draftTeam.players, number, name, defaultName),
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
        firstTeam: coinFlip(random),
      })),

    resetCoin: () => patchSetup((draft) => ({ ...draft, firstTeam: null })),

    startGame: async () => {
      const { setup, session, commit } = get();

      if (setup === null) return 'PACK_EXHAUSTED';

      // EVENING-04: партия того же вечера — счёт побед, звания и колоды вечера
      // остаются. Недоигранная прежняя сперва возвращает свои карты (INV-11).
      // Проверено скриптом (2026-09-25): вечер 1 : 0 → новая партия в HARDCORE —
      // счёт и звания целы; поверх недоигранной — цел; после сброса — 0 : 0.
      const evening = session === null ? null : abandonGame(session);

      // Монетку могли не бросить — правила требуют определённости (§4 п.4).
      const firstTeam = setup.firstTeam ?? coinFlip(random);
      const teams: ByTeam<Session['teams']['FIRST']> = {
        FIRST: { id: 'FIRST', ...setup.teams.FIRST },
        SECOND: { id: 'SECOND', ...setup.teams.SECOND },
      };

      const { game, decks } = createGame({
        gameMode: setup.gameMode,
        wordPackId: setup.wordPackId,
        firstTeam,
        decks: evening?.prankDecks ?? createPrankDecks(random),
        random,
      });

      const started = await withFirstTurn(game, teams, setup.wordPackId, setup.difficulty);

      if (started === null) return 'PACK_EXHAUSTED';

      commit({
        teams,
        gameMode: setup.gameMode,
        wordPackId: setup.wordPackId,
        difficulty: setup.difficulty,
        wins: evening?.wins ?? { FIRST: 0, SECOND: 0 },
        prankDecks: decks,
        finalTwistDeck: evening?.finalTwistDeck ?? createFinalTwistDeck(random),
        eveningStats: evening?.eveningStats ?? EMPTY_EVENING_STATS,
        game: started,
      });

      set({ setup: null });

      return 'STARTED';
    },

    pause: () => {
      const { session, commit } = get();
      const game = session?.game ?? null;

      if (session === null || game === null) return;

      const paused = pauseGame(game, now());

      if (paused !== game) commit({ ...session, game: paused });
    },

    resume: () => {
      const { session, commit } = get();
      const game = session?.game ?? null;

      if (session === null || game === null) return;

      const resumed = resumeGame(game, now());

      if (resumed !== game) commit({ ...session, game: resumed });
    },

    reveal: () =>
      patchTurn((turn, session) => {
        if (
          turn.state !== 'MINE_SETUP' &&
          turn.state !== 'EXPLAINER_SETUP' &&
          turn.state !== 'JUDGE_SETUP'
        ) {
          return null;
        }

        return { session, turn: revealTurn(turn, now()) };
      }),

    setBombWords: (fields) =>
      patchTurn((turn, session) => {
        if (turn.state !== 'MINE_SETUP') return null;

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
        // §6 экран 2 (правила 1.13): подготовка объясняющего истекает без
        // перехода — там ноль таймера запирает слово, а ход уводит кнопка.
        if (turn.state === 'MINE_SETUP') {
          return { session, turn: advanceIfExpired(turn, session.gameMode, now()) };
        }

        if (turn.state !== 'RUNNING') return null;

        const game = session.game;

        if (game === null) return null;

        return {
          session,
          turn: finishIfExpired(turn, turnContext(game, turn), now()).turn,
        };
      }),

    checkoutShop: (cart) => {
      const { session, commit } = get();
      const game = session?.game ?? null;
      const turn = game?.currentTurn ?? null;

      if (session === null || game === null || turn === null || turn.state !== 'SHOP') {
        return 'LOCKED_UNTIL_ROUND';
      }

      const mining = game.teamStates[turn.miningTeam];
      const checkout = checkoutShopCart(cart, {
        usedTiers: mining.usedPrankTiers,
        offer: mining.prankOffer,
        balance: mining.balance,
        round: turn.round,
        gameMode: game.gameMode,
      });

      if (!checkout.isAllowed) return checkout.error;

      const { activePrank, boughtTier, extraMines, balanceAfter } = checkout.purchase;
      // Правила 1.21: купленная карта остаётся в слоте использованной — не
      // уходит в отбой и не подменяется новой. В отработанные её вернёт конец
      // партии вместе с остальными картами витрины (§9).
      const usedPrankTiers =
        boughtTier === null ? mining.usedPrankTiers : [...mining.usedPrankTiers, boughtTier];

      commit({
        ...session,
        game: {
          ...game,
          currentTurn: advanceTurn({ ...turn, activePrank, extraMines }),
          teamStates: {
            ...game.teamStates,
            [turn.miningTeam]: { ...mining, balance: balanceAfter, usedPrankTiers },
          },
        },
      });

      return null;
    },

    chooseTempo: (tempo) =>
      patchTurn((turn, session) => {
        if (turn.state !== 'EXPLAINER_SETUP') return null;

        // «Темп вслепую» (§10 п.6) запирает выбор после раскрытия слова.
        const finalTwist = session.game?.finalTwist ?? null;

        return { session, turn: selectTempoInTurn(turn, tempo, session.gameMode, finalTwist) };
      }),

    disarm: (index) => {
      const { session, commit } = get();
      const game = session?.game ?? null;
      const turn = game?.currentTurn ?? null;

      if (session === null || game === null || turn === null || turn.state !== 'EXPLAINER_SETUP') {
        return 'LOCKED_UNTIL_ROUND';
      }

      const explaining = game.teamStates[turn.explainingTeam];
      const result = disarmBombWord(
        turn,
        explaining.balance,
        index,
        game.gameMode,
        game.finalTwist,
      );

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

        return { session, turn: startTurn(turn, now(), session.gameMode) };
      }),

    hitBomb: (bombWord) =>
      patchRunningTurn(
        (turn, session, game) => hitBombWord(turn, bombWord, turnContext(game, turn)).turn,
      ),

    guessed: () =>
      patchRunningTurn((turn, session, game) => guessWord(turn, turnContext(game, turn)).turn),

    wrongAnswer: () =>
      patchRunningTurn(
        (turn, session, game) => markWrongAnswer(turn, turnContext(game, turn)).turn,
      ),

    timedOut: () =>
      patchRunningTurn((turn, session, game) => timeoutTurn(turn, turnContext(game, turn)).turn),

    correctResult: (correction) => {
      const { session, commit } = get();
      const game = session?.game ?? null;
      const turn = game?.currentTurn ?? null;

      // Исправляется только ход на итогах, и не на паузе (§12).
      if (
        session === null ||
        game === null ||
        turn === null ||
        turn.state !== 'RESULT' ||
        game.pausedAt !== null
      ) {
        return 'NOT_ALLOWED';
      }

      const corrected = correctTurnResult(turn, correction, turnContext(game, turn));

      if (!corrected.isAllowed) return corrected.error;

      commit({ ...session, game: { ...game, currentTurn: corrected.turn } });

      return null;
    },

    nextTurn: async () => {
      const { session } = get();
      const game = session?.game ?? null;
      const turn = game?.currentTurn ?? null;

      // Повторное нажатие, пока первое ещё выдаёт слово: ход уже не на итогах.
      if (session === null || game === null || turn === null || turn.state !== 'RESULT') {
        return 'SKIPPED';
      }

      // §8: именно здесь начисления доходят до балансов — до этого экран итогов
      // показывает анимацию «было → стало».
      return continueAfter(session, applyTurnResult(game, turn));
    },

    startBlitzTurn: async () => {
      const { session, commit } = get();
      const game = session?.game ?? null;
      const turn = game?.currentBlitzTurn ?? null;

      if (session === null || game === null || turn === null) return 'SKIPPED';
      if (turn.startedAt !== null || game.pausedAt !== null || isBlitzBusy) return 'SKIPPED';

      isBlitzBusy = true;

      try {
        const word = await takeWord(session.wordPackId, get().packLanguage, BLITZ_DIFFICULTIES);

        // WORDS-04: простые слова кончились — ничего не записано, окно сброса набора.
        if (word === null) return 'PACK_EXHAUSTED';

        commit({ ...session, game: { ...game, currentBlitzTurn: beginBlitz(turn, now(), word) } });

        return 'BLITZ';
      } finally {
        isBlitzBusy = false;
      }
    },

    resolveBlitzWord: async (isGuessed) => {
      const { session, commit } = get();
      const game = session?.game ?? null;
      const turn = game?.currentBlitzTurn ?? null;

      if (session === null || game === null || turn === null || turn.currentWord === null) {
        return 'SKIPPED';
      }
      // Истёкший ход слов не принимает: «Угадали» после нуля — уже не в зачёт (BLITZ-04).
      if (isBlitzTurnOver(turn, now()) || game.pausedAt !== null || isBlitzBusy) return 'SKIPPED';

      isBlitzBusy = true;

      try {
        const nextWord = isLastBlitzWord(turn)
          ? null
          : await takeWord(session.wordPackId, get().packLanguage, BLITZ_DIFFICULTIES);

        if (!isLastBlitzWord(turn) && nextWord === null) return 'PACK_EXHAUSTED';

        commit({
          ...session,
          game: { ...game, currentBlitzTurn: resolveBlitz(turn, isGuessed, nextWord) },
        });

        return 'BLITZ';
      } finally {
        isBlitzBusy = false;
      }
    },

    finishBlitzTurn: async () => {
      const { session, commit } = get();
      const game = session?.game ?? null;
      const turn = game?.currentBlitzTurn ?? null;

      if (session === null || game === null || turn === null) return 'SKIPPED';
      if (!isBlitzTurnOver(turn, now()) || isBlitzBusy) return 'SKIPPED';

      const finished = finishBlitz(game);

      // Серия ещё идёт — ход второй команды; сыграна — дальше решает nextStage:
      // новая серия, если поровну, или итог партии (§11).
      if (finished.blitzLead !== null) {
        commit({ ...session, game: prepareBlitzTurn(finished) });

        return 'BLITZ';
      }

      return continueAfter(session, finished);
    },

    skipBlitz: async () => {
      const { session, commit } = get();
      const game = session?.game ?? null;

      if (session === null || game === null || isBlitzBusy || !canSkipBlitz(game)) return 'SKIPPED';

      commit(applyGameToSession(session, skipBlitz(game)));

      return 'FINISHED';
    },

    startNextGame: async () => {
      const { session, commit } = get();
      const game = session?.game ?? null;

      // Только из законченной партии: недоигранную «Ещё партию» не перечеркнёт.
      if (session === null || game === null || game.stage !== 'FINISHED') return 'SKIPPED';

      // Карты прошлой партии уже в отбое (applyGameToSession) — колоды целые.
      const { game: next, decks } = createGame({
        gameMode: session.gameMode,
        wordPackId: session.wordPackId,
        firstTeam: coinFlip(random),
        decks: session.prankDecks,
        random,
      });
      const started = await withFirstTurn(
        next,
        session.teams,
        session.wordPackId,
        session.difficulty,
      );

      if (started === null) return 'PACK_EXHAUSTED';

      commit({ ...session, prankDecks: decks, game: started });

      return 'NEXT_TURN';
    },

    startFinal: async () => {
      const { session } = get();
      const game = session?.game ?? null;

      // Второе касание «Поехали»: ход уже создан — пересоздать его значило бы
      // выдать первой команде второе слово.
      if (session === null || game === null || game.currentTurn !== null) return 'SKIPPED';

      return continueAfter(session, game);
    },
  };
});

/**
 * §4: «Объясняет №2 · Аня» — номер и имя показываются вместе (SETUP-09).
 *
 * Списки приходят аргументом: строка собирается на показ, а язык знает только
 * слой приложения (`useTeamNameLists`), store о нём не осведомлён.
 */
export const explainerLabel = (lists: TeamNameLists, session: Session, team: TeamId): string => {
  const teamState = session.game?.teamStates[team];

  if (teamState === undefined) return '';

  const number = explainerFor(session.teams[team], teamState);
  const player = session.teams[team].players.find((item) => item.number === number);

  if (player === undefined) return '';

  return `№${player.number} · ${playerDisplayName(lists, session.teams[team].nounId, player)}`;
};

// ─── Действия хода (§6, §15) ─────────────────────────────────────────────

/**
 * Что делать дальше после итога хода. Возвращается экрану, потому что решение
 * «следующий ход / выбор в финале / блиц / конец партии» определяется
 * правилами (§5, §10, §11), а не навигацией.
 */
export type NextStep =
  | 'NEXT_TURN'
  | 'FINAL_ENTRY'
  | 'BLITZ'
  | 'FINISHED'
  /** WORDS-04: слова набора кончились — партия стоит на итогах, ничего не записано. */
  | 'PACK_EXHAUSTED'
  /** Действие неприменимо (двойное нажатие, партии нет): экрану показывать нечего. */
  | 'SKIPPED';
