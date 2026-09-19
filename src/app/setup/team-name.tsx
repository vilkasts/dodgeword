import { useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ApprovedStamp } from '@/components/setup/approved-stamp';
import { NameReel } from '@/components/setup/name-reel';
import { VersusOverlay } from '@/components/setup/versus-overlay';
import { AnimalIcon } from '@/components/ui/animal-icon';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DiceIcon } from '@/components/ui/dice-icon';
import { SCREEN_PADDING, Screen } from '@/components/ui/screen';
import { TEAM_NAME_LISTS, TEAM_NOUN_TEXTS, shortTeamName, teamNounId } from '@/game';
import type { TeamId } from '@/game';
import { useGameStore } from '@/store/game-store';

const SETUP_STEP = 1;
const SETUP_STEPS_TOTAL = 3;
const TEAMS_TOTAL = 2;
const REELS_TOTAL = 2;
const TEAM_ORDER: readonly TeamId[] = ['FIRST', 'SECOND'];

// Барабаны идут в разном темпе и встают не разом — так это выглядит живее,
// чем два синхронных колеса. Правый крутится дольше и проматывает больше слов.
const ADJECTIVE_SPIN = { steps: 12, durationMs: 1050 };
const NOUN_SPIN = { steps: 17, durationMs: 1500 };
const ANIMAL_SIZE = 108;
const ANIMAL_FADE_MS = 260;

/** Название — «прилагательное + существительное»; барабанам нужны позиции обоих слов. */
const wordIndexes = (name: string): { adjective: number; noun: number } => {
  const noun = shortTeamName(name);
  const adjective = name.slice(0, name.length - noun.length).trim();

  return {
    adjective: Math.max(0, TEAM_NAME_LISTS.adjectives.indexOf(adjective)),
    noun: Math.max(0, TEAM_NOUN_TEXTS.indexOf(noun)),
  };
};

const TeamNameScreen = () => {
  const { t } = useTranslation('team-name');
  const router = useRouter();

  const setup = useGameStore((state) => state.setup);
  const respinTeamName = useGameStore((state) => state.respinTeamName);

  const [teamOrder, setTeamOrder] = useState(0);
  // Токен прокрутки: барабанам важно не название, а факт «крутанули ещё раз».
  const [spinToken, setSpinToken] = useState(0);

  const team = TEAM_ORDER[teamOrder] ?? 'FIRST';
  const name = setup?.teams[team].name ?? '';

  /**
   * Название показывается только после остановки барабанов: пока они крутятся,
   * наклейка с готовым названием выдавала бы результат заранее.
   */
  const [settledName, setSettledName] = useState(name);
  const [isSpinning, setIsSpinning] = useState(false);
  // Счётчик доехавших барабанов — в ref: он не влияет на разметку.
  const spinningReels = useRef(0);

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
    setSettledName(useGameStore.getState().setup?.teams[team].name ?? '');
    setIsSpinning(false);
  }, [team]);

  const onSpin = useCallback(() => {
    respinTeamName(team);
    startSpin();
  }, [respinTeamName, startSpin, team]);

  // Штамп «ПРИНЯТО» — обеим командам; после второй следом идёт экран мечей.
  const [isReadyShown, setIsReadyShown] = useState(false);
  const [isVersusShown, setIsVersusShown] = useState(false);
  const [freeArea, setFreeArea] = useState<{ top: number; height: number } | null>(null);

  const onNext = useCallback(() => setIsReadyShown(true), []);

  const onReadyDone = useCallback(() => {
    setIsReadyShown(false);

    if (teamOrder + 1 < TEAMS_TOTAL) {
      setTeamOrder(teamOrder + 1);
      startSpin();

      return;
    }

    setIsVersusShown(true);
  }, [startSpin, teamOrder]);

  if (setup === null) return null;

  const indexes = wordIndexes(name);

  return (
    <Screen testID="team-name">
      <View className="flex-1 gap-4">
        <View className="gap-1">
          <Text className="font-body-extrabold text-label text-cocoa">
            {t('step', { step: SETUP_STEP, total: SETUP_STEPS_TOTAL })}
          </Text>
          {/* Чья очередь — крупно: мелкий чип в углу игроки не замечали. */}
          <Text className="font-display text-display-md text-ink" testID="team-name.team-title">
            {t('teamNumber', { index: teamOrder + 1 })}
          </Text>
          <Text className="font-body text-base text-cocoa">{t('title')}</Text>
        </View>

        <Card testID="team-name.reels" variant="highlighted">
          <View className="flex-row gap-3">
            <NameReel
              durationMs={ADJECTIVE_SPIN.durationMs}
              items={TEAM_NAME_LISTS.adjectives}
              spinSteps={ADJECTIVE_SPIN.steps}
              spinToken={spinToken}
              targetIndex={indexes.adjective}
              testID="team-name.wheel-adj"
              onSettled={onReelSettled}
            />
            <NameReel
              durationMs={NOUN_SPIN.durationMs}
              items={TEAM_NOUN_TEXTS}
              spinSteps={NOUN_SPIN.steps}
              spinToken={spinToken}
              targetIndex={indexes.noun}
              testID="team-name.wheel-noun"
              onSettled={onReelSettled}
            />
          </View>
        </Card>

        <View className="items-center">
          <View className="relative -rotate-1">
            <View className="absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-btn-sm bg-ink" />
            <View className="rounded-btn-sm border-2 border-ink bg-honey px-6 py-3">
              <Text className="font-display text-display-sm text-ink" testID="team-name.result">
                {settledName}
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          className="relative h-14 flex-row items-center justify-center gap-2.5 rounded-btn-sm border-2 border-ink bg-card"
          testID="team-name.btn-spin"
          onPress={onSpin}
        >
          <DiceIcon size={22} />
          <Text className="font-body-extrabold text-base text-ink">{t('spin')}</Text>
        </Pressable>

        <Text className="text-center font-body text-body-sm text-cocoa">{t('hint')}</Text>

        {/* Свободная зона: зверь команды, а печать «ПРИНЯТО» ляжет поверх него. */}
        <View
          className="flex-1 items-center justify-center"
          onLayout={(event) => {
            const { y, height } = event.nativeEvent.layout;

            // onLayout меряет от внутренней рамки экрана, а слой печати лежит
            // от его края — без этой поправки печать вставала выше зверя.
            setFreeArea({ top: y + SCREEN_PADDING, height });
          }}
        >
          {!isSpinning && (
            <Animated.View entering={FadeIn.duration(ANIMAL_FADE_MS)} key={settledName}>
              <AnimalIcon
                animalId={teamNounId(TEAM_NAME_LISTS, settledName) ?? ''}
                size={ANIMAL_SIZE}
                testID="team-name.animal"
              />
            </Animated.View>
          )}
        </View>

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
          label={t('approved')}
          testID="team-name.overlay-ready"
          onDone={onReadyDone}
        />
      )}

      {isVersusShown && (
        <VersusOverlay
          actionLabel={t('toPlayers')}
          caption={t('readyBoth')}
          firstName={setup.teams.FIRST.name}
          secondName={setup.teams.SECOND.name}
          testID="team-name.overlay-versus"
          onNext={() => router.push('/setup/players')}
        />
      )}
    </Screen>
  );
};

export default TeamNameScreen;
