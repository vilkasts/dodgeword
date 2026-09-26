import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { EveningScoreCard } from '@/components/main/evening-score-card';
import { DodgeDemo } from '@/components/main/dodge-demo';
import { GameStatusCard } from '@/components/main/game-status-card';
import { NewGameDialog } from '@/components/main/new-game-dialog';
import { Button } from '@/components/ui/button';
import { CALM_INK_BOX, CatDrawing } from '@/components/ui/mascot-cat';
import { CAT_EMOTIONS } from '@/components/ui/mascot-cat-shapes';
import { GearIcon } from '@/components/ui/gear-icon';
import { SCREEN_PADDING, Screen } from '@/components/ui/screen';
import { GameConfig, teamDisplayName } from '@/game';
import type { Session } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { explainerLabel, useGameStore } from '@/store/game-store';

/** LAUNCH-03: партия считается недоигранной, пока она не дошла до конца. */
const unfinishedGame = (session: Session): Session['game'] =>
  session.game !== null && session.game.stage !== 'FINISHED' ? session.game : null;

/**
 * Кот 2.0 у логотипа — по контуру, без полей холста, в масштабе 1:1: голова
 * 36, как у прежнего кота.
 */
const LOGO_CAT_SIZE = CALM_INK_BOX.width;

const Index = () => {
  const { t } = useTranslation('main');
  // Название игры — общий namespace: оно одно на всё приложение и на сторы.
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const [isNewGameDialogOpen, setIsNewGameDialogOpen] = useState(false);
  // Размер свободной середины: демка ужимается под него, а не наоборот.
  const [demoBox, setDemoBox] = useState({ width: 0, height: 0 });
  const teamNames = useTeamNameLists();

  const session = useGameStore((state) => state.session);
  const isRestored = useGameStore((state) => state.isRestored);
  const restore = useGameStore((state) => state.restore);
  const discardGame = useGameStore((state) => state.discardGame);
  const endSession = useGameStore((state) => state.endSession);
  const startSetup = useGameStore((state) => state.startSetup);

  useEffect(() => {
    void restore();
  }, [restore]);

  const game = session === null ? null : session.game;
  const pending = session === null ? null : unfinishedGame(session);

  // Правила 1.38: вне вечера спрашивать не о чем — сразу подготовка; в идущем
  // вечере «Новая игра» спрашивает, кто играет дальше (EVENING-02/04, LAUNCH-04).
  const onNewGame = useCallback(() => {
    if (session !== null) {
      setIsNewGameDialogOpen(true);

      return;
    }

    startSetup();
    router.push('/setup/team-name');
  }, [router, session, startSetup]);

  // EVENING-04: те же команды — подготовка с режима; недоигранная партия
  // брошена, её карты вернулись в колоды вечера.
  const onSameTeams = useCallback(() => {
    setIsNewGameDialogOpen(false);
    if (pending !== null) discardGame();
    startSetup();
    router.push('/setup/mode');
  }, [discardGame, pending, router, startSetup]);

  // EVENING-02: новый вечер — сразу к барабанам, пустой главный между ними был
  // бы лишней остановкой. `endSession` выбрасывает и недоигранную партию.
  const onNewTeams = useCallback(() => {
    setIsNewGameDialogOpen(false);
    endSession();
    startSetup();
    router.push('/setup/team-name');
  }, [endSession, router, startSetup]);

  return (
    <Screen testID="main">
      <View className="flex-1 gap-4">
        {/* Кот обрезан по контуру (CALM_INK_BOX), поэтому отступы обычные; flex-1
            не пускает фразу за край экрана ни в каком языке — она переносится. */}
        <View className="flex-row items-center gap-3.5 pt-3">
          <CatDrawing
            drawingKey="calm"
            shapes={CAT_EMOTIONS.calm}
            size={LOGO_CAT_SIZE}
            viewBox={CALM_INK_BOX}
          />
          <View className="flex-1 gap-0.5">
            {/* Название — такой же перевод, как всё остальное: по-русски игра
                зовётся иначе, и логотип обязан меняться вместе с языком. */}
            <Text
              className="-rotate-2 font-display text-display-md text-ink"
              testID="main.app-name"
            >
              {tCommon('appName')}
            </Text>
            <Text className="font-body text-sm text-cocoa">{t('tagline')}</Text>
          </View>
        </View>

        {session !== null && (
          <EveningScoreCard
            firstName={teamDisplayName(teamNames, session.teams.FIRST)}
            firstWins={session.wins.FIRST}
            label={t('eveningScore')}
            secondName={teamDisplayName(teamNames, session.teams.SECOND)}
            secondWins={session.wins.SECOND}
            testID="main.evening-score"
          />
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
                      teamNames,
                      session.teams[pending.currentTurn?.explainingTeam ?? 'FIRST'],
                    ),
                    player: explainerLabel(
                      teamNames,
                      session,
                      pending.currentTurn?.explainingTeam ?? 'FIRST',
                    ),
                  })
            }
            score={t('gameScore', {
              first: teamDisplayName(teamNames, session.teams.FIRST),
              firstScore: game.teamStates.FIRST.balance,
              second: teamDisplayName(teamNames, session.teams.SECOND),
              secondScore: game.teamStates.SECOND.balance,
            })}
            testID="main.result-card"
            tone={pending === null ? 'calm' : 'alert'}
          />
        )}

        {/* Пустая середина экрана: пока вечера нет, её занимает демка, дальше —
            карточки счёта и партии, ради которых экран и существует.

            Отрицательные поля выводят её за отступы экрана: демка идёт от края
            до края, и кот выходит из-за реальной грани, а не из-за рамки
            компонента. Обрезка здесь же — иначе он был бы виден «за кулисами». */}
        <View
          className="flex-1 items-center justify-center overflow-hidden"
          style={{ marginHorizontal: -SCREEN_PADDING }}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;

            setDemoBox((current) =>
              current.width === width && current.height === height ? current : { width, height },
            );
          }}
        >
          {session === null && demoBox.width > 0 && (
            <DodgeDemo
              availableHeight={demoBox.height}
              availableWidth={demoBox.width}
              labels={{
                mines: t('demo.mines', { returnObjects: true }),
                badge: t('demo.badge'),
              }}
            />
          )}
        </View>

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

        {/* Окно называет цену конкретно: что копится, что обнулится и — отдельным
            текстом — что недоигранная партия пропадёт при любом ответе. */}
        {isNewGameDialogOpen && session !== null && (
          <NewGameDialog
            closeLabel={t('newGameDialog.close')}
            newTeamsLabel={t('newGameDialog.newTeams')}
            note={t(pending === null ? 'newGameDialog.note' : 'newGameDialog.noteUnfinished', {
              first: teamDisplayName(teamNames, session.teams.FIRST),
              firstWins: session.wins.FIRST,
              second: teamDisplayName(teamNames, session.teams.SECOND),
              secondWins: session.wins.SECOND,
            })}
            sameTeamsLabel={t('newGameDialog.sameTeams')}
            title={t('newGameDialog.title')}
            onClose={() => setIsNewGameDialogOpen(false)}
            onNewTeams={onNewTeams}
            onSameTeams={onSameTeams}
          />
        )}

        {/* До чтения снимка не показываем ни «Продолжить», ни счёт: иначе кнопки мигают. */}
        {!isRestored && <View className="absolute inset-0 bg-butter" testID="main.loading" />}
      </View>
    </Screen>
  );
};

export default Index;
