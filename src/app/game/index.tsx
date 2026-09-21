import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { ExplainerStep } from '@/components/game/explainer-step';
import { HandoverStep } from '@/components/game/handover-step';
import { RoundBanner } from '@/components/game/round-banner';
import { ShopStep } from '@/components/game/shop-step';
import { TrapSetupStep } from '@/components/game/trap-setup-step';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { GameConfig, isFirstTurnOfRound, roundUnlock, turnDeadlineAt } from '@/game';
import type { Turn } from '@/game';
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
  const router = useRouter();

  const session = useGameStore((state) => state.session);
  const advance = useGameStore((state) => state.advance);
  const buyCurse = useGameStore((state) => state.buyCurse);
  const buyExtraTrap = useGameStore((state) => state.buyExtraTrap);
  const reveal = useGameStore((state) => state.reveal);
  const chooseTempo = useGameStore((state) => state.chooseTempo);
  const setBombWords = useGameStore((state) => state.setBombWords);
  const expireIfDue = useGameStore((state) => state.expireIfDue);
  const discardGame = useGameStore((state) => state.discardGame);

  // QUIT-02: партия отбрасывается целиком, вечер и счёт побед целы (§14).
  const onQuit = (): void => {
    discardGame();
    router.replace('/');
  };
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
          onQuit={onQuit}
          onReveal={reveal}
        />
        {bannerLayer}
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
          bombWordCount={turn.bombWords.length}
          deadlineAt={turnDeadlineAt(turn, session.gameMode)}
          explainer={explaining.players.find((player) => player.number === turn.explainer) ?? null}
          explainingTeam={explaining}
          isRevealed={turn.revealedAt !== null}
          round={turn.round}
          targetWord={turn.targetWord}
          tempo={turn.tempo}
          trappingTeam={session.teams[turn.trappingTeam]}
          onChooseTempo={chooseTempo}
          onQuit={onQuit}
          onReady={advance}
          onReveal={reveal}
        />
        {bannerLayer}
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
      </>
    );
  }

  // Остальные состояния хода — пункты 6.6 и 6.7 плана. Заглушка держит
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
    </>
  );
};

export default GameScreen;
