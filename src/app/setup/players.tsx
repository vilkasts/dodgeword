import { Stack, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Text, View } from 'react-native';

import { PlayerCard } from '@/components/setup/player-card';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MascotCat } from '@/components/ui/mascot-cat';
import { EdgeSwipeArea } from '@/components/ui/edge-swipe-area';
import { ReorderableList } from '@/components/ui/reorderable-list';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Stepper } from '@/components/ui/stepper';
import { GameConfig, playerDisplayName, teamDisplayName } from '@/game';
import type { TeamId } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useGameStore } from '@/store/game-store';

const SETUP_STEP = 2;
const SETUP_STEPS_TOTAL = 3;
const TEAMS_TOTAL = 2;
const TEAM_ORDER: readonly TeamId[] = ['FIRST', 'SECOND'];
const FIRST_TEAM_ORDER = 0;
const FIRST_PLAYER_NUMBER = 1;
/** Холст кота 2.0 — 80 в ширину против 64 у простого: ×1.25 держит голову прежней. */
const CAT_SIZE = 42;

const PlayersScreen = () => {
  const teamNames = useTeamNameLists();
  const { t } = useTranslation('players');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();

  const setup = useGameStore((state) => state.setup);
  const setPlayerCount = useGameStore((state) => state.setPlayerCount);
  const resetPlayerName = useGameStore((state) => state.resetPlayerName);
  const movePlayer = useGameStore((state) => state.movePlayer);
  const renamePlayer = useGameStore((state) => state.renamePlayer);

  const [teamOrder, setTeamOrder] = useState(FIRST_TEAM_ORDER);
  // Правка идёт по одному имени. Черновика нет: текст живёт в самом поле и
  // приходит с событием конца ввода (6.26.1).
  const [editedNumber, setEditedNumber] = useState<number | null>(null);

  const team = TEAM_ORDER[teamOrder] ?? 'FIRST';
  const isLastTeam = teamOrder + 1 >= TEAMS_TOTAL;

  /**
   * SETUP-08: пустое имя отклоняет `renamePlayer` — прежнее остаётся; имя по
   * умолчанию один в один — не ручное. Карточка закрывается в любом случае.
   */
  const onSubmitEdit = useCallback(
    (number: number, text: string) => {
      const nounId = setup?.teams[team].nounId ?? '';
      const defaultName = playerDisplayName(teamNames, nounId, { number, customName: null });

      renamePlayer(team, number, text, defaultName);
      // Касание по другой карточке могло открыть её раньше, чем пришёл конец
      // ввода этой: закрываем только свою правку, чужую не трогаем.
      setEditedNumber((current) => (current === number ? null : current));
    },
    [renamePlayer, setup, team, teamNames],
  );

  const onNext = useCallback(() => {
    if (!isLastTeam) {
      setTeamOrder(teamOrder + 1);

      return;
    }

    router.push('/setup/mode');
  }, [isLastTeam, router, teamOrder]);

  /** Возврат как на шаге названий: к первой команде, затем к барабанам. */
  const onBack = useCallback((): boolean => {
    if (teamOrder > FIRST_TEAM_ORDER) {
      setTeamOrder(teamOrder - 1);

      return true;
    }

    if (router.canGoBack()) router.back();
    else router.replace('/setup/team-name');

    return true;
  }, [router, teamOrder]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBack);

    return () => subscription.remove();
  }, [onBack]);

  if (setup === null) return null;

  const draftTeam = setup.teams[team];
  // Цепочка очереди собирается по составу: при трёх игроках это «№1 → №2 →
  // №3 → снова №1». Стрелка и «№» — тоже строки локали (в другом языке «#»).
  const queueChain = [
    ...draftTeam.players.map((player) => t('queueTag', { number: player.number })),
    t('queueAgain', { number: draftTeam.players[0]?.number ?? FIRST_PLAYER_NUMBER }),
  ].join(t('queueSeparator'));

  return (
    <>
      {/* Жест от края обязан делать то же, что стрелка в углу: у шага есть
          подшаги (вторая команда), и родной жест стека проскакивал бы их
          целиком, выбрасывая на предыдущий экран (6.1.4). */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <EdgeSwipeArea onSwipe={onBack} />

      <Screen isScrollable testID="players">
        <View className="flex-1 gap-4">
          {/* Название — приложение после «команде», в именительном падеже (§4). */}
          <ScreenHeader
            action={
              <BackButton
                accessibilityLabel={tCommon('back')}
                testID="players.btn-back"
                onPress={onBack}
              />
            }
            label={t('step', { step: SETUP_STEP, total: SETUP_STEPS_TOTAL })}
            title={t('title', { team: teamDisplayName(teamNames, draftTeam) })}
            titleTestID="players.team-title"
          />

          <Card testID="players.count-card">
            <View className="flex-row items-center justify-between">
              <Text className="font-body-extrabold text-base text-ink">{t('countLabel')}</Text>
              <Stepper
                max={GameConfig.maxPlayersPerTeam}
                min={GameConfig.minPlayersPerTeam}
                testID="players.count"
                value={draftTeam.players.length}
                onChange={(count) => setPlayerCount(team, count)}
              />
            </View>
          </Card>

          {/* Пока имя вписывается, перетаскивание выключено (6.26): касание по
              полю дольше 200 мс включало жест, он поднимал карточку и отнимал
              у поля фокус — ввод закрывался со старым именем в черновике. */}
          <ReorderableList
            gap="loose"
            isDragEnabled={editedNumber === null}
            items={draftTeam.players}
            keyOf={(player) => player.number}
            renderItem={(player) => {
              const name = playerDisplayName(teamNames, draftTeam.nounId, player);

              return (
                <PlayerCard
                  canReset={player.customName !== null}
                  handleTestID={`players.handle-${player.number}`}
                  hint={player.customName === null ? t('hintTap') : t('hintManual')}
                  isEditing={editedNumber === player.number}
                  name={name}
                  nameTestID={`players.name-${player.number}`}
                  number={player.number}
                  resetLabel={t('resetLabel', { number: player.number })}
                  resetTestID={`players.reset-${player.number}`}
                  testID={`players.card-${player.number}`}
                  onPressName={() => setEditedNumber(player.number)}
                  onReset={() => resetPlayerName(team, player.number)}
                  onSubmitName={(text) => onSubmitEdit(player.number, text)}
                />
              );
            }}
            testID="players.list"
            onMove={(from, to) => movePlayer(team, from, to)}
          />

          <View className="flex-row items-start gap-2.5 px-1">
            <View className="shrink-0">
              <MascotCat emotion="calm" size={CAT_SIZE} />
            </View>
            <Text className="flex-1 font-body text-body-sm text-cocoa">
              {t('queueHint', { chain: queueChain })}
            </Text>
          </View>

          <View className="flex-1" />

          <Button
            label={isLastTeam ? t('next') : t('nextTeam', { index: teamOrder + 2 })}
            testID="players.btn-next"
            onPress={onNext}
          />
        </View>
      </Screen>
    </>
  );
};

export default PlayersScreen;
