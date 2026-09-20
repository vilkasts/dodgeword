import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { EveningScoreCard } from '@/components/main/evening-score-card';
import { GameStatusCard } from '@/components/main/game-status-card';
import { Button } from '@/components/ui/button';
import { Cat } from '@/components/ui/cat';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { GearIcon } from '@/components/ui/gear-icon';
import { Screen } from '@/components/ui/screen';
import { GameConfig, TEAM_NAME_LISTS, teamDisplayName } from '@/game';
import type { Session } from '@/game';
import { explainerLabel, useGameStore } from '@/store/game-store';

/** LAUNCH-03: партия считается недоигранной, пока она не дошла до конца. */
const unfinishedGame = (session: Session): Session['game'] =>
  session.game !== null && session.game.stage !== 'FINISHED' ? session.game : null;

/** Какое подтверждение открыто; null — экран без диалога. */
type MainDialog = 'NEW_GAME' | 'RESET_SCORE';

const Index = () => {
  const { t } = useTranslation('main');
  const router = useRouter();
  const [dialog, setDialog] = useState<MainDialog | null>(null);

  const session = useGameStore((state) => state.session);
  const isRestored = useGameStore((state) => state.isRestored);
  const restore = useGameStore((state) => state.restore);
  const discardGame = useGameStore((state) => state.discardGame);
  const endSession = useGameStore((state) => state.endSession);
  const startSetup = useGameStore((state) => state.startSetup);

  useEffect(() => {
    void restore();
  }, [restore]);

  const goToSetup = useCallback(() => {
    startSetup();
    router.push('/setup/team-name');
  }, [router, startSetup]);

  // LAUNCH-04: «Новая игра» поверх недоигранной — только с подтверждением.
  const onNewGame = useCallback(() => {
    if (session === null || unfinishedGame(session) === null) {
      goToSetup();

      return;
    }

    setDialog('NEW_GAME');
  }, [goToSetup, session]);

  const onConfirmNewGame = useCallback(() => {
    setDialog(null);
    discardGame();
    goToSetup();
  }, [discardGame, goToSetup]);

  const onConfirmResetScore = useCallback(() => {
    setDialog(null);
    endSession();
  }, [endSession]);

  const game = session === null ? null : session.game;
  const pending = session === null ? null : unfinishedGame(session);

  return (
    <Screen testID="main">
      <View className="flex-1 gap-4">
        <View className="flex-row items-center gap-3.5 pt-3">
          <Cat />
          <View className="gap-0.5">
            <Text className="-rotate-2 font-display text-display-md text-ink">Dodgeword</Text>
            <Text className="font-body text-sm text-cocoa">{t('tagline')}</Text>
          </View>
        </View>

        {session !== null && (
          <EveningScoreCard
            firstName={teamDisplayName(TEAM_NAME_LISTS, session.teams.FIRST)}
            firstWins={session.wins.FIRST}
            label={t('eveningScore')}
            secondName={teamDisplayName(TEAM_NAME_LISTS, session.teams.SECOND)}
            secondWins={session.wins.SECOND}
            testID="main.evening-score"
          />
        )}

        {/* Сброс живёт под карточкой счёта, а не в подвале экрана: кнопка
            относится к ней одной, и рядом понятно, что именно обнулится. */}
        {session !== null && (
          <View className="flex-row justify-end">
            <Button
              label={t('resetScore')}
              testID="main.btn-reset-score"
              variant="ghost"
              onPress={() => setDialog('RESET_SCORE')}
            />
          </View>
        )}

        {session !== null && game !== null && (
          <GameStatusCard
            label={pending === null ? t('lastGame') : t('unfinishedGame')}
            meta={
              pending === null
                ? null
                : t('roundProgress', { round: pending.round, total: GameConfig.roundsTotal })
            }
            note={
              pending === null
                ? t('gameOver')
                : t('turnOf', {
                    team: teamDisplayName(
                      TEAM_NAME_LISTS,
                      session.teams[pending.currentTurn?.explainingTeam ?? 'FIRST'],
                    ),
                    player: explainerLabel(session, pending.currentTurn?.explainingTeam ?? 'FIRST'),
                  })
            }
            score={t('gameScore', {
              first: teamDisplayName(TEAM_NAME_LISTS, session.teams.FIRST),
              firstScore: game.teamStates.FIRST.balance,
              second: teamDisplayName(TEAM_NAME_LISTS, session.teams.SECOND),
              secondScore: game.teamStates.SECOND.balance,
            })}
            testID="main.result-card"
            tone={pending === null ? 'calm' : 'alert'}
          />
        )}

        <View className="flex-1" />

        <View className="gap-3.5">
          {pending !== null && (
            <Button
              label={t('continueGame')}
              testID="main.btn-continue"
              onPress={() => router.push('/game')}
            />
          )}
          <Button
            label={t('newGame')}
            testID="main.btn-new-game"
            variant={pending === null ? 'primary' : 'secondary'}
            onPress={onNewGame}
          />
          {/* Настройки — такая же кнопка, белая: нижняя строка-ссылка терялась
              рядом с двумя крупными кнопками. */}
          <Button
            icon={<GearIcon />}
            label={t('settings')}
            testID="main.btn-settings"
            variant="secondary"
            onPress={() => router.push('/settings')}
          />
        </View>

        {dialog === 'NEW_GAME' && (
          <ConfirmDialog
            closeLabel={t('newGameConfirm.close')}
            confirmLabel={t('newGameConfirm.confirm')}
            note={t('newGameConfirm.note')}
            testID="main.new-game-dialog"
            title={t('newGameConfirm.title')}
            onClose={() => setDialog(null)}
            onConfirm={onConfirmNewGame}
          />
        )}

        {dialog === 'RESET_SCORE' && (
          <ConfirmDialog
            closeLabel={t('resetScoreConfirm.close')}
            confirmLabel={t('resetScoreConfirm.confirm')}
            note={t('resetScoreConfirm.note')}
            testID="main.reset-score-dialog"
            title={t('resetScoreConfirm.title')}
            onClose={() => setDialog(null)}
            onConfirm={onConfirmResetScore}
          />
        )}

        {/* До чтения снимка не показываем ни «Продолжить», ни счёт: иначе кнопки мигают. */}
        {!isRestored && <View className="absolute inset-0 bg-butter" testID="main.loading" />}
      </View>
    </Screen>
  );
};

export default Index;
