import { Stack, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Text, View } from 'react-native';

import { ExplainerStep } from '@/components/game/explainer-step';
import { HandoverStep } from '@/components/game/handover-step';
import { JudgeStep } from '@/components/game/judge-step';
import { PackExhaustedLayer } from '@/components/game/pack-exhausted-layer';
import { QuitGameDialog } from '@/components/game/quit-game-dialog';
import { ResultStep } from '@/components/game/result-step';
import { RoundBanner } from '@/components/game/round-banner';
import { ShopStep } from '@/components/game/shop-step';
import { TrapSetupStep } from '@/components/game/trap-setup-step';
import { Button } from '@/components/ui/button';
import { EdgeSwipeArea } from '@/components/ui/edge-swipe-area';
import { Screen } from '@/components/ui/screen';
import {
  GameConfig,
  isFirstTurnOfRound,
  planNextTurn,
  activeBombWords,
  roundUnlock,
  teamDisplayName,
  turnDeadlineAt,
} from '@/game';
import type { Turn } from '@/game';
import { silenceMusic } from '@/hooks/use-music';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useWordPacks } from '@/hooks/use-word-packs';
import { useGameStore } from '@/store/game-store';

/**
 * Хаб хода: единственный маршрут этапа 6. Экраны §15 — это состояния одного
 * хода, а не точки истории навигации: будь у каждого свой маршрут, кнопка
 * «назад» возвращала бы к уже прожитому состоянию (к ловушкам после того, как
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
  const { t: tCommon } = useTranslation('common');
  const { t: tQuit } = useTranslation('quit');
  const router = useRouter();
  const teamNames = useTeamNameLists();

  const session = useGameStore((state) => state.session);
  const advance = useGameStore((state) => state.advance);
  const buyCurse = useGameStore((state) => state.buyCurse);
  const buyExtraTrap = useGameStore((state) => state.buyExtraTrap);
  const reveal = useGameStore((state) => state.reveal);
  const chooseTempo = useGameStore((state) => state.chooseTempo);
  const disarm = useGameStore((state) => state.disarm);
  const beginTurn = useGameStore((state) => state.beginTurn);
  const guessed = useGameStore((state) => state.guessed);
  const hitBomb = useGameStore((state) => state.hitBomb);
  const timedOut = useGameStore((state) => state.timedOut);
  const nextTurn = useGameStore((state) => state.nextTurn);
  const setBombWords = useGameStore((state) => state.setBombWords);
  const expireIfDue = useGameStore((state) => state.expireIfDue);
  const discardGame = useGameStore((state) => state.discardGame);
  const resetWordPack = useGameStore((state) => state.resetWordPack);
  const isAddonUnlocked = useGameStore((state) => state.isAddonUnlocked);
  const wordPacks = useWordPacks();

  // WORDS-04: слова кончились на переходе к следующему ходу. Store в этом
  // случае ничего не записывает — ход стоит на итогах, и после сброса набора
  // тот же переход просто повторяется, без двойного начисления.
  const [isPackExhausted, setPackExhausted] = useState(false);

  const goNext = useCallback(async (): Promise<void> => {
    const step = await nextTurn();

    if (step === 'PACK_EXHAUSTED') setPackExhausted(true);
  }, [nextTurn]);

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

  // Аппаратная «назад» на Android ведёт туда же, куда крестик. Без перехвата
  // она вываливала бы из партии молча — родного жеста стека здесь уже нет.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setQuitAsked(true);

      return true;
    });

    return () => subscription.remove();
  }, []);
  // Прочитанная подсказка живёт до конца раунда и только в памяти экрана:
  // §14 запрещает хранить что-либо сверх снимка партии, а перечитать баннер
  // после перезапуска — не потеря.
  const [readBannerRound, setReadBannerRound] = useState<number | null>(null);

  const game = session?.game ?? null;
  const turn = game?.currentTurn ?? null;
  // §5, ROUND-01: подсказка — перед первым ходом раунда, в раунде 1 её нет.
  const unlock = game === null ? null : roundUnlock(game.round);
  const isBannerShown =
    game !== null && unlock !== null && isFirstTurnOfRound(game) && readBannerRound !== game.round;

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
          onClose={() => setQuitAsked(false)}
          onConfirm={onQuit}
        />
      )}
    </>
  );

  const bannerLayer =
    isBannerShown && game !== null && unlock !== null ? (
      <RoundBanner
        roundLabel={tRound('label', { round: game.round })}
        startLabel={tRound('start')}
        testID="round.banner-new-rules"
        title={tRound('bannerTitle')}
        unlockNote={tRound(`unlock.${unlock}.note`)}
        unlockTitle={tRound(`unlock.${unlock}.title`)}
        onStart={() => setReadBannerRound(game.round)}
      />
    ) : null;

  if (session !== null && game !== null && turn !== null && turn.state === 'TRAP_SETUP') {
    // §6: ловушки вписывает A, слово принадлежит ходу B — подписи берут обе команды.
    const explaining = session.teams[turn.explainingTeam];

    return (
      <>
        <TrapSetupStep
          activeCurse={turn.activeCurse}
          deadlineAt={turnDeadlineAt(turn, session.gameMode)}
          explainer={explaining.players.find((player) => player.number === turn.explainer) ?? null}
          explainingTeam={explaining}
          extraTraps={turn.extraTraps}
          hasTrapTimer={GameConfig.modes[session.gameMode].hasTrapSetupTimer}
          isRevealed={turn.revealedAt !== null}
          round={turn.round}
          targetWord={turn.targetWord}
          trappingTeam={session.teams[turn.trappingTeam]}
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
    // §6 экран 2: телефон у объясняющей команды; мины ставила ловушечная, и её
    // имя остаётся на экране контекстом — заслонку игрок видит один раз.
    const explaining = session.teams[turn.explainingTeam];

    return (
      <>
        <ExplainerStep
          activeCurse={turn.activeCurse}
          balance={game.teamStates[turn.explainingTeam].balance}
          bombWordCount={activeBombWords(turn.bombWords, turn.disarmedBombIndex).length}
          deadlineAt={turnDeadlineAt(turn, session.gameMode)}
          disarmedBombNumber={turn.disarmedBombIndex === null ? null : turn.disarmedBombIndex + 1}
          explainer={explaining.players.find((player) => player.number === turn.explainer) ?? null}
          explainingTeam={explaining}
          isRevealed={turn.revealedAt !== null}
          round={turn.round}
          targetWord={turn.targetWord}
          tempo={turn.tempo}
          trappingTeam={session.teams[turn.trappingTeam]}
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
    // §6 экран 3: телефон снова у ловушечной команды — она судит свой же ход.
    // Оба состояния рисует один экран: до «Старта» и после на нём одно и то же,
    // меняется только то, идёт ли отсчёт.
    const explaining = session.teams[turn.explainingTeam];
    const isRunning = turn.state === 'RUNNING';

    return (
      <>
        <JudgeStep
          activeCurse={turn.activeCurse}
          bombWords={turn.bombWords}
          deadlineAt={turnDeadlineAt(turn, session.gameMode)}
          disarmedBombIndex={turn.disarmedBombIndex}
          explainer={explaining.players.find((player) => player.number === turn.explainer) ?? null}
          explainingTeam={explaining}
          hitBombWords={isRunning ? turn.hitBombWords : []}
          isRunning={isRunning}
          round={turn.round}
          targetWord={turn.targetWord}
          tempo={turn.tempo}
          trappingTeam={session.teams[turn.trappingTeam]}
          onGuessed={guessed}
          onHitBomb={hitBomb}
          onQuit={askQuit}
          onStart={beginTurn}
          onTimedOut={timedOut}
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
    const plan = planNextTurn(game, session.teams);

    return (
      <>
        <ResultStep
          explainer={explaining.players.find((player) => player.number === turn.explainer) ?? null}
          explainingBalance={game.teamStates[turn.explainingTeam].balance}
          explainingTeam={explaining}
          // §8: в EASY подрывов могло быть несколько — называем последний.
          hitBombWord={turn.hitBombWords[turn.hitBombWords.length - 1] ?? null}
          nextTeamName={
            plan === null ? null : teamDisplayName(teamNames, session.teams[plan.explainingTeam])
          }
          outcome={turn.outcome}
          pointsExplaining={turn.pointsExplaining}
          pointsTrapping={turn.pointsTrapping}
          targetWord={turn.targetWord}
          tempo={turn.tempo}
          trappingBalance={game.teamStates[turn.trappingTeam].balance}
          trappingTeam={session.teams[turn.trappingTeam]}
          onNext={() => void goNext()}
        />
        {isPackExhausted && (
          <PackExhaustedLayer
            isAddonUnlocked={isAddonUnlocked}
            packName={
              wordPacks.find((pack) => pack.id === session.wordPackId)?.name ?? session.wordPackId
            }
            testID="game.pack-exhausted"
            onClose={() => setPackExhausted(false)}
            onReset={() => {
              setPackExhausted(false);
              void resetWordPack(session.wordPackId).then(goNext);
            }}
          />
        )}
        {bannerLayer}
        {quitLayer}
      </>
    );
  }

  if (session !== null && game !== null && turn !== null && turn.state === 'SHOP') {
    return (
      <>
        <ShopStep
          activeCurse={turn.activeCurse}
          extraTraps={turn.extraTraps}
          round={turn.round}
          team={session.teams[turn.trappingTeam]}
          teamState={game.teamStates[turn.trappingTeam]}
          onBuyCurse={buyCurse}
          onBuyExtraTrap={buyExtraTrap}
          onLeave={advance}
        />
        {bannerLayer}
        {quitLayer}
      </>
    );
  }

  if (session !== null && turn !== null && isHandover(turn.state)) {
    // §6: телефон едет к объясняющей команде, к конкретному игроку;
    // к судье — ко всей ловушечной команде, судит любой её игрок.
    const isToExplainer = turn.state === 'HANDOVER_TO_EXPLAINER';

    return (
      <>
        <HandoverStep
          explainerNumber={isToExplainer ? turn.explainer : null}
          team={session.teams[isToExplainer ? turn.explainingTeam : turn.trappingTeam]}
          onPass={advance}
        />
        {bannerLayer}
        {quitLayer}
      </>
    );
  }

  // Финал, блиц и конец партии — пункты 7.1–7.3 плана. Заглушка держит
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
