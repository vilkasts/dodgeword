import { Stack, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ApprovedStamp } from '@/components/setup/approved-stamp';
import { NameReel } from '@/components/setup/name-reel';
import { VersusOverlay } from '@/components/setup/versus-overlay';
import { AnimalIcon } from '@/components/ui/animal-icon';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EdgeSwipeArea } from '@/components/ui/edge-swipe-area';
import { ReloadIcon } from '@/components/ui/reload-icon';
import { SCREEN_PADDING, Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { TEAM_ADJECTIVE_IDS, TEAM_NOUN_IDS, teamDisplayName } from '@/game';
import type { TeamId, TeamIdentity } from '@/game';
import { useHaptics } from '@/hooks/use-haptics';
import { useTeamNameLists, useTeamNameTexts } from '@/hooks/use-team-names';
import { useGameStore } from '@/store/game-store';

const SETUP_STEP = 1;
const SETUP_STEPS_TOTAL = 3;
const TEAMS_TOTAL = 2;
const REELS_TOTAL = 2;
const TEAM_ORDER: readonly TeamId[] = ['FIRST', 'SECOND'];
const FIRST_TEAM_ORDER = 0;
/** Первая прокрутка стартует сразу: ноль означал бы показ без анимации. */
const FIRST_SPIN_TOKEN = 1;
/** Пробел держит высоту наклейки, пока названия ещё нет. */
const NAME_PLACEHOLDER = ' ';

// Барабаны идут в разном темпе и встают не разом — так это выглядит живее,
// чем два синхронных колеса. Правый крутится дольше и проматывает больше слов.
const ADJECTIVE_SPIN = { steps: 12, durationMs: 1050 };
const NOUN_SPIN = { steps: 17, durationMs: 1500 };
/** Совпадает с классом `h-27 w-27` слота под зверя (tailwind.config.js). */
const ANIMAL_SIZE = 108;
const SPIN_ICON_SIZE = 22;
const ANIMAL_FADE_MS = 260;

/** Барабанам нужны позиции слов — ищутся по идентификаторам, не по тексту. */
const wordIndexes = (identity: TeamIdentity): { adjective: number; noun: number } => ({
  adjective: Math.max(0, TEAM_ADJECTIVE_IDS.indexOf(identity.adjectiveId)),
  noun: Math.max(0, TEAM_NOUN_IDS.indexOf(identity.nounId)),
});

const EMPTY_IDENTITY: TeamIdentity = { adjectiveId: '', nounId: '' };

/** Команда по её порядку на шаге — из store, а не из замыкания экрана. */
const teamIdentityAt = (order: number): TeamIdentity =>
  useGameStore.getState().setup?.teams[TEAM_ORDER[order] ?? 'FIRST'] ?? EMPTY_IDENTITY;

const TeamNameScreen = () => {
  const { t } = useTranslation('team-name');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const { tap } = useHaptics();
  const teamNames = useTeamNameLists();
  const reelTexts = useTeamNameTexts();

  const setup = useGameStore((state) => state.setup);
  const respinTeamName = useGameStore((state) => state.respinTeamName);
  const cancelSetup = useGameStore((state) => state.cancelSetup);

  const [teamOrder, setTeamOrder] = useState(FIRST_TEAM_ORDER);
  // Самая дальняя команда, которая уже крутила барабаны: после возврата
  // повторный проход показывает выбранное название, а не крутит заново.
  const [spunOrder, setSpunOrder] = useState(FIRST_TEAM_ORDER);
  // Токен прокрутки: барабанам важно не название, а факт «крутанули ещё раз».
  // Начинается с единицы: первая команда крутит барабаны сразу на входе.
  const [spinToken, setSpinToken] = useState(FIRST_SPIN_TOKEN);

  const team = TEAM_ORDER[teamOrder] ?? 'FIRST';
  const identity = setup?.teams[team] ?? EMPTY_IDENTITY;

  /**
   * Название показывается только после остановки барабанов: пока они крутятся,
   * наклейка с готовым названием выдавала бы результат заранее.
   */
  const [settledIdentity, setSettledIdentity] = useState(EMPTY_IDENTITY);
  const [isSpinning, setIsSpinning] = useState(true);
  // Счётчик доехавших барабанов — в ref: он не влияет на разметку.
  const spinningReels = useRef(REELS_TOTAL);

  const startSpin = useCallback(() => {
    spinningReels.current = REELS_TOTAL;
    setIsSpinning(true);
    setSpinToken((token) => token + 1);
  }, []);

  const onReelSettled = useCallback(() => {
    spinningReels.current -= 1;

    if (spinningReels.current > 0) return;

    // Название берётся из store, а не из замыкания: к моменту остановки
    // команда могла смениться, и актуально только состояние черновика.
    setSettledIdentity(useGameStore.getState().setup?.teams[team] ?? EMPTY_IDENTITY);
    setIsSpinning(false);
  }, [team]);

  /**
   * Толчок только по кнопке: первая прокрутка запускается сама при входе на
   * шаг, и хаптика там читалась бы как вибрация «ни с чего».
   */
  const onSpin = useCallback(() => {
    tap();
    respinTeamName(team);
    startSpin();
  }, [respinTeamName, startSpin, tap, team]);

  /** Переход к уже выбранному названию: барабаны встают на него без прокрутки. */
  const showTeam = useCallback((order: number) => {
    setTeamOrder(order);
    setSettledIdentity(teamIdentityAt(order));
  }, []);

  // Штамп «ПРИНЯТО» — обеим командам; после второй следом идёт экран мечей.
  const [isReadyShown, setIsReadyShown] = useState(false);
  const [isVersusShown, setIsVersusShown] = useState(false);
  const [freeArea, setFreeArea] = useState<{ top: number; height: number } | null>(null);

  const onNext = useCallback(() => setIsReadyShown(true), []);

  const onReadyDone = useCallback(() => {
    setIsReadyShown(false);

    const next = teamOrder + 1;

    if (next >= TEAMS_TOTAL) {
      setIsVersusShown(true);

      return;
    }

    // Команда, которая шага ещё не проходила, крутит барабаны сама; после
    // возврата название у неё уже выбрано — оно просто стоит на месте.
    if (next > spunOrder) {
      setSpunOrder(next);
      setTeamOrder(next);
      startSpin();

      return;
    }

    showTeam(next);
  }, [showTeam, spunOrder, startSpin, teamOrder]);

  /**
   * Возврат на шаг назад (SETUP-10). Один обработчик и для стрелки, и для
   * аппаратной кнопки Android — иначе они разошлись бы в поведении.
   *
   * Наложения — слои, а не маршруты, поэтому «назад» сначала снимает их.
   */
  const onBack = useCallback((): boolean => {
    if (isVersusShown) {
      setIsVersusShown(false);

      return true;
    }

    if (isReadyShown) {
      setIsReadyShown(false);

      return true;
    }

    if (teamOrder > FIRST_TEAM_ORDER) {
      showTeam(teamOrder - 1);

      return true;
    }

    // С первого шага уходим на главный: черновик подготовки нигде не хранится,
    // вечер остаётся нетронутым, повторный вход начнёт подготовку заново.
    cancelSetup();

    if (router.canGoBack()) router.back();
    else router.replace('/');

    return true;
  }, [cancelSetup, isReadyShown, isVersusShown, router, showTeam, teamOrder]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBack);

    return () => subscription.remove();
  }, [onBack]);

  if (setup === null) return null;

  const indexes = wordIndexes(identity);
  const settledName = teamDisplayName(teamNames, settledIdentity);

  return (
    <>
      {/* Жест от края обязан делать то же, что стрелка в углу: у шага есть
          подшаги (вторая команда), и родной жест стека проскакивал бы их
          целиком, выбрасывая на предыдущий экран (6.1.4). */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <EdgeSwipeArea onSwipe={onBack} />

      <Screen testID="team-name">
        <View className="flex-1 gap-4">
          {/* Чья очередь — крупно: мелкий чип в углу игроки не замечали. */}
          <ScreenHeader
            action={
              <BackButton
                accessibilityLabel={tCommon('back')}
                testID="team-name.btn-back"
                onPress={onBack}
              />
            }
            label={t('step', { step: SETUP_STEP, total: SETUP_STEPS_TOTAL })}
            subtitle={t('title')}
            title={t('teamNumber', { index: teamOrder + 1 })}
            titleTestID="team-name.team-title"
          />

          <Card testID="team-name.reels" variant="highlighted">
            <View className="flex-row gap-3">
              <NameReel
                durationMs={ADJECTIVE_SPIN.durationMs}
                items={reelTexts.adjectives}
                spinSteps={ADJECTIVE_SPIN.steps}
                spinToken={spinToken}
                targetIndex={indexes.adjective}
                testID="team-name.wheel-adj"
                onSettled={onReelSettled}
              />
              <NameReel
                durationMs={NOUN_SPIN.durationMs}
                items={reelTexts.nouns}
                spinSteps={NOUN_SPIN.steps}
                spinToken={spinToken}
                targetIndex={indexes.noun}
                testID="team-name.wheel-noun"
                onSettled={onReelSettled}
              />
            </View>
          </Card>

          <Text className="text-center font-body text-body-sm text-cocoa">{t('hint')}</Text>

          {/* Свободная зона: зверь и под ним название — по центру между подсказкой
              и «Крутануть ещё раз» на любом экране; печать «ПРИНЯТО» ляжет поверх. */}
          <View
            className="flex-1 items-center justify-center gap-4"
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;

              // onLayout меряет от внутренней рамки экрана, а слой печати лежит
              // от его края — без этой поправки печать вставала выше зверя.
              setFreeArea({ top: y + SCREEN_PADDING, height });
            }}
          >
            <View className="h-27 w-27">
              {!isSpinning && (
                <Animated.View
                  entering={FadeIn.duration(ANIMAL_FADE_MS)}
                  key={settledIdentity.nounId}
                >
                  <AnimalIcon
                    animalId={settledIdentity.nounId}
                    size={ANIMAL_SIZE}
                    testID="team-name.animal"
                  />
                </Animated.View>
              )}
            </View>

            {/* Наклейки команд кренятся в разные стороны — как и на слое мечей.
              Крен задаётся ключом, а не сменой класса: NativeWind не переживает
              смену класса-трансформации у живого элемента (nativewind#1536). */}
            <View
              className={
                teamOrder === FIRST_TEAM_ORDER ? 'relative -rotate-1' : 'relative rotate-1'
              }
              key={teamOrder === FIRST_TEAM_ORDER ? 'tilt-left' : 'tilt-right'}
            >
              <View className="absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-btn-sm bg-ink" />
              <View className="min-w-plate items-center rounded-btn-sm border-2 border-ink bg-honey px-6 py-3">
                <Text className="font-display text-display-sm text-ink" testID="team-name.result">
                  {settledName === '' ? NAME_PLACEHOLDER : settledName}
                </Text>
              </View>
            </View>
          </View>

          <Pressable
            className="relative h-14 flex-row items-center justify-center gap-2.5 rounded-btn-sm border-2 border-ink bg-card"
            testID="team-name.btn-spin"
            onPress={onSpin}
          >
            <ReloadIcon size={SPIN_ICON_SIZE} />
            <Text className="font-body-extrabold text-base text-ink">{t('spin')}</Text>
          </Pressable>

          <Button
            isDisabled={isSpinning}
            label={t('next')}
            testID="team-name.btn-next"
            onPress={onNext}
          />
        </View>

        {isReadyShown && (
          <ApprovedStamp
            area={freeArea}
            isTiltedRight={teamOrder !== FIRST_TEAM_ORDER}
            label={t('approved')}
            testID="team-name.overlay-ready"
            onDone={onReadyDone}
          />
        )}

        {isVersusShown && (
          <VersusOverlay
            actionLabel={t('toPlayers')}
            backLabel={tCommon('back')}
            hint={t('readyBothHint')}
            stepLabel={t('step', { step: SETUP_STEP, total: SETUP_STEPS_TOTAL })}
            title={t('readyBoth')}
            firstAnimalId={setup.teams.FIRST.nounId}
            firstName={teamDisplayName(teamNames, setup.teams.FIRST)}
            secondAnimalId={setup.teams.SECOND.nounId}
            secondName={teamDisplayName(teamNames, setup.teams.SECOND)}
            testID="team-name.overlay-versus"
            onBack={onBack}
            onNext={() => router.push('/setup/players')}
          />
        )}
      </Screen>
    </>
  );
};

export default TeamNameScreen;
