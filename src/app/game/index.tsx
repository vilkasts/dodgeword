import { Stack, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, BackHandler, Text, View } from 'react-native';

import { ExplainerStep } from '@/components/game/explainer-step';
import { HandoverStep } from '@/components/game/handover-step';
import { JudgeStep } from '@/components/game/judge-step';
import { BlitzStep } from '@/components/game/blitz-step';
import { FinalEntryStep } from '@/components/game/final-entry-step';
import { GameEndStep } from '@/components/game/game-end-step';
import { PackExhaustedLayer } from '@/components/game/pack-exhausted-layer';
import { PauseStep } from '@/components/game/pause-step';
import { QuitGameDialog } from '@/components/game/quit-game-dialog';
import { ResultStep } from '@/components/game/result-step';
import { ModeIntro } from '@/components/game/mode-intro';
import { RoundBanner } from '@/components/game/round-banner';
import { ShopStep } from '@/components/game/shop-step';
import { MineSetupStep } from '@/components/game/mine-setup-step';
import { Button } from '@/components/ui/button';
import { EdgeSwipeArea } from '@/components/ui/edge-swipe-area';
import { Screen } from '@/components/ui/screen';
import {
  GameConfig,
  isFirstTurnOfRound,
  applyTurnResult,
  nextStage,
  activeBombWords,
  answersLimit,
  roundUnlocks,
  teamDisplayName,
  turnContext,
  turnDeadlineAt,
  wrongAnswersAtStart,
} from '@/game';
import type { Turn } from '@/game';
import { silenceMusic } from '@/hooks/use-music';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useWordPacks } from '@/hooks/use-word-packs';
import { useGameStore } from '@/store/game-store';
import type { NextStep } from '@/store/game-store';

/**
 * Хаб хода: единственный маршрут этапа 6. Экраны §15 — это состояния одного
 * хода, а не точки истории навигации: будь у каждого свой маршрут, кнопка
 * «назад» возвращала бы к уже прожитому состоянию (к минам после того, как
 * телефон уехал к объясняющему). Поэтому состояние выбирает, что рисовать,
 * а не куда переходить.
 *
 * Сам маршрут только выбирает шаг и отдаёт ему данные партии — сборка
 * подписей и состояние показа живут в шагах (ARCHITECTURE §4, «маршруты
 * тонкие»).
 */
const isHandover = (state: Turn['state']): boolean =>
  state === 'HANDOVER_TO_EXPLAINER' || state === 'HANDOVER_TO_JUDGE';

const GameScreen = () => {
  const { t: tRound } = useTranslation('round');
  const { t: tShop } = useTranslation('shop');
  const { t: tCommon } = useTranslation('common');
  const { t: tQuit } = useTranslation('quit');
  const router = useRouter();
  const teamNames = useTeamNameLists();

  const session = useGameStore((state) => state.session);
  const advance = useGameStore((state) => state.advance);
  const checkoutShop = useGameStore((state) => state.checkoutShop);
  const reveal = useGameStore((state) => state.reveal);
  const chooseTempo = useGameStore((state) => state.chooseTempo);
  const disarm = useGameStore((state) => state.disarm);
  const beginTurn = useGameStore((state) => state.beginTurn);
  const guessed = useGameStore((state) => state.guessed);
  const wrongAnswer = useGameStore((state) => state.wrongAnswer);
  const hitBomb = useGameStore((state) => state.hitBomb);
  const timedOut = useGameStore((state) => state.timedOut);
  const nextTurn = useGameStore((state) => state.nextTurn);
  const startFinal = useGameStore((state) => state.startFinal);
  const startBlitzTurn = useGameStore((state) => state.startBlitzTurn);
  const resolveBlitzWord = useGameStore((state) => state.resolveBlitzWord);
  const finishBlitzTurn = useGameStore((state) => state.finishBlitzTurn);
  const skipBlitz = useGameStore((state) => state.skipBlitz);
  const startNextGame = useGameStore((state) => state.startNextGame);
  const correctResult = useGameStore((state) => state.correctResult);
  const setBombWords = useGameStore((state) => state.setBombWords);
  const expireIfDue = useGameStore((state) => state.expireIfDue);
  const discardGame = useGameStore((state) => state.discardGame);
  const pause = useGameStore((state) => state.pause);
  const resume = useGameStore((state) => state.resume);
  const resetWordPack = useGameStore((state) => state.resetWordPack);
  const isAddonUnlocked = useGameStore((state) => state.isAddonUnlocked);
  const wordPacks = useWordPacks();

  // WORDS-04: слова кончились на переходе к следующему ходу — с итогов или с
  // выбора порядка финала. Store в этом случае ничего не записывает, поэтому
  // хранится само прерванное действие: после сброса набора оно просто
  // повторяется, без двойного начисления. null — окна нет.
  const [retryAfterReset, setRetryAfterReset] = useState<(() => Promise<NextStep>) | null>(null);

  const runStep = useCallback(async (action: () => Promise<NextStep>): Promise<void> => {
    const step = await action();

    // Функцию в состояние кладут обёрткой: иначе React вызвал бы её как «апдейтер».
    if (step === 'PACK_EXHAUSTED') setRetryAfterReset(() => action);
  }, []);

  const goNext = useCallback(() => runStep(nextTurn), [runStep, nextTurn]);

  // Выход из партии — свойство маршрута, а не отдельного экрана хода: просят
  // о нём крестик, жест от края и аппаратная «назад», а окно одно на всех.
  const [isQuitAsked, setQuitAsked] = useState(false);
  const askQuit = useCallback(() => setQuitAsked(true), []);

  // QUIT-02: партия отбрасывается целиком, вечер и счёт побед целы (§14).
  const onQuit = (): void => {
    // Музыка прикрытия живёт в модуле: экран уже не успеет её выключить сам.
    silenceMusic();
    discardGame();
    router.replace('/');
  };

  // QUIT-07, правила 1.23: партия встаёт на паузу и ждёт «Продолжить».
  const onQuitLater = (): void => {
    silenceMusic();
    pause();
    router.replace('/');
  };

  // С экрана паузы — просто на главный: партия так и стоит на паузе.
  const leavePause = useCallback((): void => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);

  // Аппаратная «назад» на Android ведёт туда же, куда крестик. Без перехвата
  // она вываливала бы из партии молча — родного жеста стека здесь уже нет.
  // На экране паузы крестика нет, и «назад» там — просто стрелка на главный.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      const current = useGameStore.getState().session?.game;

      // Сыгранную партию не на что ставить на паузу — «назад» просто на главный.
      if (current?.stage === 'FINISHED') router.replace('/');
      else if (current?.pausedAt != null) leavePause();
      else setQuitAsked(true);

      return true;
    });

    return () => subscription.remove();
  }, [leavePause, router]);

  /**
   * PAUSE-02: свернули посреди хода — партия встаёт на паузу сама, и если
   * приложение убьют в фоне, назавтра таймер не окажется истёкшим. Вернулись,
   * не закрыв, — пауза снимается без экрана паузы: телефон так и лежал у
   * того, у кого был. Флаг и в ref, и в состоянии: слушатель читает ref (он
   * живёт дольше рендера), а рендер по состоянию не показывает экран паузы
   * на время сворачивания.
   */
  const isBackgroundPauseRef = useRef(false);
  const [isBackgroundPause, setBackgroundPause] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (appState) => {
      const store = useGameStore.getState();
      const current = store.session?.game ?? null;

      if (appState === 'background') {
        // Уже на паузе (экран паузы) или партия доиграна — ставить нечего.
        if (current === null || current.pausedAt !== null || current.result !== null) return;

        isBackgroundPauseRef.current = true;
        setBackgroundPause(true);
        store.pause();

        return;
      }

      if (appState === 'active' && isBackgroundPauseRef.current) {
        isBackgroundPauseRef.current = false;
        setBackgroundPause(false);
        store.resume();
      }
    });

    return () => subscription.remove();
  }, []);
  // Прочитанная подсказка живёт до конца раунда и только в памяти экрана:
  // §14 запрещает хранить что-либо сверх снимка партии, а перечитать баннер
  // после перезапуска — не потеря.
  const [readBannerRound, setReadBannerRound] = useState<number | null>(null);

  const game = session?.game ?? null;
  const turn = game?.currentTurn ?? null;
  // §5, ROUND-01: подсказка — перед первым ходом раунда, где что-то открылось.
  // Новинок в раунде бывает не больше одной: у HARDCORE, где магазин и
  // разминирование открываются вместе, баннеров до финала нет (правила 1.26).
  const unlock = game === null ? null : (roundUnlocks(game.round, game.gameMode)[0] ?? null);
  const isBannerShown =
    game !== null && unlock !== null && isFirstTurnOfRound(game) && readBannerRound !== game.round;
  // ROUND-06: HARDCORE рассказывает о себе одним окном перед первым ходом партии.
  const modeRule = game === null ? null : GameConfig.modes[game.gameMode];
  const isIntroShown =
    game !== null &&
    modeRule !== null &&
    modeRule.hasModeIntro &&
    game.round === 1 &&
    isFirstTurnOfRound(game) &&
    readBannerRound !== game.round;

  const quitLayer = (
    <>
      {/* Родной жест стека делает pop и предотвратить его публичным API нельзя,
          поэтому он выключен, а от края ловит своя полоса. */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <EdgeSwipeArea testID="game.edge-back" onSwipe={askQuit} />
      {isQuitAsked && (
        <QuitGameDialog
          closeLabel={tQuit('close')}
          confirmLabel={tQuit('confirm')}
          note={tQuit('note')}
          title={tQuit('title')}
          laterLabel={tQuit('later')}
          onClose={() => setQuitAsked(false)}
          onConfirm={onQuit}
          onLater={onQuitLater}
        />
      )}
    </>
  );

  const packLayer =
    retryAfterReset !== null && session !== null ? (
      <PackExhaustedLayer
        isAddonUnlocked={isAddonUnlocked}
        packName={
          wordPacks.find((pack) => pack.id === session.wordPackId)?.name ?? session.wordPackId
        }
        testID="game.pack-exhausted"
        onClose={() => setRetryAfterReset(null)}
        onReset={() => {
          setRetryAfterReset(null);
          void resetWordPack(session.wordPackId).then(() => runStep(retryAfterReset));
        }}
      />
    ) : null;

  const introLayer =
    isIntroShown && game !== null && modeRule !== null && modeRule.answersPerTurn !== null ? (
      <ModeIntro
        answersPerTurn={modeRule.answersPerTurn}
        closeLabel={tRound('start')}
        points={[
          tRound('hardcoreIntro.tempo'),
          tRound('hardcoreIntro.shop', {
            price: tShop('points', { count: modeRule.disarmPrice }),
          }),
          tRound('hardcoreIntro.answer'),
          tRound('hardcoreIntro.attempts', { count: modeRule.answersPerTurn }),
        ]}
        startLabel={tRound('start')}
        title={tRound('hardcoreIntro.title')}
        onStart={() => setReadBannerRound(game.round)}
      />
    ) : null;

  const bannerLayer =
    introLayer ??
    (isBannerShown && game !== null && unlock !== null ? (
      <RoundBanner
        roundLabel={tRound('label', { round: game.round })}
        startLabel={tRound('start')}
        testID="round.banner-new-rules"
        title={tRound('bannerTitle')}
        unlockNote={tRound(`unlock.${unlock}.note`)}
        unlockTitle={tRound(`unlock.${unlock}.title`)}
        onStart={() => setReadBannerRound(game.round)}
      />
    ) : null);

  // PAUSE-01: партия на паузе открывается не ходом, а экраном паузы — часы
  // пойдут по его кнопке, которую нажмёт тот, чей экран дальше.
  if (session !== null && game !== null && game.pausedAt !== null && !isBackgroundPause) {
    return <PauseStep game={game} session={session} onBack={leavePause} onResume={resume} />;
  }

  if (session !== null && game !== null && turn !== null && turn.state === 'MINE_SETUP') {
    // §6: мины вписывает A, слово принадлежит ходу B — подписи берут обе команды.
    const explaining = session.teams[turn.explainingTeam];

    return (
      <>
        <MineSetupStep
          activePrank={turn.activePrank}
          deadlineAt={turnDeadlineAt(turn, session.gameMode, game.finalTwist)}
          pausedAt={game.pausedAt}
          explainer={explaining.players.find((player) => player.number === turn.explainer) ?? null}
          explainingTeam={explaining}
          extraMines={turn.extraMines}
          finalTwist={game.finalTwist}
          gameMode={session.gameMode}
          isRevealed={turn.revealedAt !== null}
          round={turn.round}
          targetWord={turn.targetWord}
          miningTeam={session.teams[turn.miningTeam]}
          onChangeBombWords={setBombWords}
          onExpire={expireIfDue}
          onNext={advance}
          onQuit={askQuit}
          onReveal={reveal}
        />
        {bannerLayer}
        {quitLayer}
      </>
    );
  }

  if (session !== null && game !== null && turn !== null && turn.state === 'EXPLAINER_SETUP') {
    // §6 экран 2: телефон у объясняющей команды; мины ставила минирующая, и её
    // имя остаётся на экране контекстом — заслонку игрок видит один раз.
    const explaining = session.teams[turn.explainingTeam];

    return (
      <>
        <ExplainerStep
          activePrank={turn.activePrank}
          gameMode={session.gameMode}
          balance={game.teamStates[turn.explainingTeam].balance}
          bombWordCount={activeBombWords(turn.bombWords, turn.disarmedBombIndex).length}
          deadlineAt={turnDeadlineAt(turn, session.gameMode, game.finalTwist)}
          pausedAt={game.pausedAt}
          disarmedBombNumber={turn.disarmedBombIndex === null ? null : turn.disarmedBombIndex + 1}
          explainer={explaining.players.find((player) => player.number === turn.explainer) ?? null}
          explainingTeam={explaining}
          finalTwist={game.finalTwist}
          isRevealed={turn.revealedAt !== null}
          round={turn.round}
          targetWord={turn.targetWord}
          tempo={turn.tempo}
          miningTeam={session.teams[turn.miningTeam]}
          onChooseTempo={chooseTempo}
          // EXPL-05: отказы ловит сам store, кнопка к этому моменту уже неактивна.
          onDisarm={(index) => void disarm(index)}
          onQuit={askQuit}
          onReady={advance}
          onReveal={reveal}
        />
        {bannerLayer}
        {quitLayer}
      </>
    );
  }

  if (
    session !== null &&
    game !== null &&
    turn !== null &&
    (turn.state === 'JUDGE_SETUP' || turn.state === 'RUNNING')
  ) {
    // §6 экран 3: телефон снова у минирующей команды — она судит свой же ход.
    // Оба состояния рисует один экран: до «Старта» и после на нём одно и то же,
    // меняется только то, идёт ли отсчёт.
    const explaining = session.teams[turn.explainingTeam];
    const isRunning = turn.state === 'RUNNING';
    // Правила 1.25/1.27: ответы считают в HARDCORE и под «Ответом по слову» в
    // NORMAL; в остальных ходах ряда «Мимо» нет. Под «Тремя попытками» две
    // лапки зачёркнуты с первого кадра, ещё до «Старта» (JUDGE-14).
    const answersPerTurn = answersLimit(turn.activePrank, session.gameMode);
    const answersUsed = isRunning
      ? turn.wrongAnswers
      : wrongAnswersAtStart(turn.activePrank, session.gameMode);

    return (
      <>
        <JudgeStep
          activePrank={turn.activePrank}
          answers={answersPerTurn === null ? null : { used: answersUsed, total: answersPerTurn }}
          bombWords={turn.bombWords}
          deadlineAt={turnDeadlineAt(turn, session.gameMode, game.finalTwist)}
          pausedAt={game.pausedAt}
          disarmedBombIndex={turn.disarmedBombIndex}
          explainer={explaining.players.find((player) => player.number === turn.explainer) ?? null}
          explainingTeam={explaining}
          hitBombWords={isRunning ? turn.hitBombWords : []}
          finalTwist={game.finalTwist}
          isRunning={isRunning}
          round={turn.round}
          targetWord={turn.targetWord}
          tempo={turn.tempo}
          miningTeam={session.teams[turn.miningTeam]}
          onGuessed={guessed}
          onHitBomb={hitBomb}
          onQuit={askQuit}
          onStart={beginTurn}
          onTimedOut={timedOut}
          onWrongAnswer={wrongAnswer}
        />
        {bannerLayer}
        {quitLayer}
      </>
    );
  }

  if (session !== null && game !== null && turn !== null && turn.state === 'RESULT') {
    // §8: числа посчитаны правилами в момент события — экран их только показывает.
    // Все три исхода рисует один экран: у исхода свой тон, кот и тексты,
    // но это данные, а не второй экран.
    const explaining = session.teams[turn.explainingTeam];
    // Кнопка называет то, что сделает store по нажатию: та же `nextStage` от
    // партии с уже применённым итогом (6.7.1). Считать от партии без него —
    // значит видеть раунд на ход короче и называть команду, что только сходила.
    // Исправленный итог (1.24) меняет и подпись: ничья в финале может стать победой.
    const stage = nextStage(applyTurnResult(game, turn), session.teams);

    return (
      <>
        <ResultStep
          context={turnContext(game, turn)}
          explainer={explaining.players.find((player) => player.number === turn.explainer) ?? null}
          explainingBalance={game.teamStates[turn.explainingTeam].balance}
          explainingTeam={explaining}
          next={
            stage.kind === 'NEXT_TURN'
              ? {
                  kind: 'NEXT_TURN',
                  teamName: teamDisplayName(teamNames, session.teams[stage.plan.explainingTeam]),
                }
              : { kind: stage.kind }
          }
          miningBalance={game.teamStates[turn.miningTeam].balance}
          miningTeam={session.teams[turn.miningTeam]}
          turn={turn}
          onCorrect={correctResult}
          onNext={() => void goNext()}
        />
        {packLayer}
        {bannerLayer}
        {quitLayer}
      </>
    );
  }

  if (session !== null && game !== null && turn !== null && turn.state === 'SHOP') {
    return (
      <>
        <ShopStep
          gameMode={session.gameMode}
          round={turn.round}
          team={session.teams[turn.miningTeam]}
          teamState={game.teamStates[turn.miningTeam]}
          onCheckout={checkoutShop}
          onQuit={askQuit}
        />
        {bannerLayer}
        {quitLayer}
      </>
    );
  }

  if (session !== null && turn !== null && isHandover(turn.state)) {
    // §6: телефон едет к объясняющей команде, к конкретному игроку;
    // к судье — ко всей минирующей команде, судит любой её игрок.
    const isToExplainer = turn.state === 'HANDOVER_TO_EXPLAINER';

    return (
      <>
        <HandoverStep
          explainerNumber={isToExplainer ? turn.explainer : null}
          team={session.teams[isToExplainer ? turn.explainingTeam : turn.miningTeam]}
          onPass={advance}
        />
        {bannerLayer}
        {quitLayer}
      </>
    );
  }

  // §10 п.1, правила 1.30: вход в финал — счёт, правила раунда, подвох и выбор
  // порядка на одном экране; первый ход финала начинается сразу, без баннера.
  if (
    session !== null &&
    game !== null &&
    turn === null &&
    game.stage === 'FINAL' &&
    game.finalTwist !== null
  ) {
    return (
      <>
        <FinalEntryStep
          game={game}
          session={session}
          twist={game.finalTwist}
          onStart={() => void runStep(startFinal)}
          onQuit={askQuit}
        />
        {packLayer}
        {quitLayer}
      </>
    );
  }

  // §11, правила 1.34: блиц — «Ещё не всё потеряно!» (или отказ), потом слова по одному.
  if (
    session !== null &&
    game !== null &&
    game.stage === 'BLITZ' &&
    game.currentBlitzTurn !== null
  ) {
    return (
      <>
        <BlitzStep
          game={game}
          session={session}
          turn={game.currentBlitzTurn}
          onNext={() => void runStep(finishBlitzTurn)}
          onQuit={askQuit}
          onResolve={(isGuessed) => void runStep(() => resolveBlitzWord(isGuessed))}
          onSkipBlitz={() => void runStep(skipBlitz)}
          onStart={() => void runStep(startBlitzTurn)}
        />
        {packLayer}
        {quitLayer}
      </>
    );
  }

  // §14, FINAL-07, BLITZ-06: партия сыграна — итог, счёт вечера, «Ещё партию».
  if (session !== null && game !== null && game.stage === 'FINISHED' && game.result !== null) {
    return (
      <>
        <GameEndStep
          game={game}
          result={game.result}
          session={session}
          onHome={() => router.replace('/')}
          onNextGame={() => void runStep(startNextGame)}
        />
        {packLayer}
      </>
    );
  }

  // Прочие стадии без экрана — заглушка держит «Продолжить» главного рабочим. Заглушка держит
  // «Продолжить» главного экрана рабочим (LAUNCH-03).
  return (
    <>
      <Screen testID="game">
        <View className="flex-1 justify-center gap-4">
          <Text className="font-display text-display-sm text-ink">{tCommon('comingSoon')}</Text>
          <Button
            label={tCommon('back')}
            testID="game.btn-back"
            variant="secondary"
            onPress={router.back}
          />
        </View>
      </Screen>
      {bannerLayer}
      {quitLayer}
    </>
  );
};

export default GameScreen;
