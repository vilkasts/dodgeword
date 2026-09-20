import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { HandoverScreen } from '@/components/game/handover-screen';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { TEAM_NAME_LISTS, playerDisplayName, teamDisplayName } from '@/game';
import type { Turn } from '@/game';
import { useGameStore } from '@/store/game-store';

/**
 * Хаб хода: единственный маршрут этапа 6. Экраны §15 — это состояния одного
 * хода, а не точки истории навигации: будь у каждого свой маршрут, кнопка
 * «назад» возвращала бы к уже прожитому состоянию (к ловушкам после того, как
 * телефон уехал к объясняющему). Поэтому состояние выбирает, что рисовать,
 * а не куда переходить.
 */
const isHandover = (state: Turn['state']): boolean =>
  state === 'HANDOVER_TO_EXPLAINER' || state === 'HANDOVER_TO_JUDGE';

const GameScreen = () => {
  const { t } = useTranslation('handover');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();

  const session = useGameStore((state) => state.session);
  const advance = useGameStore((state) => state.advance);

  const turn = session?.game?.currentTurn ?? null;

  if (session !== null && turn !== null && isHandover(turn.state)) {
    // §6: телефон едет к объясняющей команде, к конкретному игроку;
    // к судье — ко всей ловушечной команде, судит любой её игрок.
    const isToExplainer = turn.state === 'HANDOVER_TO_EXPLAINER';
    const team = session.teams[isToExplainer ? turn.explainingTeam : turn.trappingTeam];
    const explainer = team.players.find((player) => player.number === turn.explainer) ?? null;

    return (
      <HandoverScreen
        explainerLine={
          isToExplainer && explainer !== null
            ? t('explains', { player: playerDisplayName(TEAM_NAME_LISTS, team.nounId, explainer) })
            : null
        }
        note={isToExplainer ? t('noteExplainer') : t('noteJudge')}
        passToLabel={t('passTo')}
        tapLabel={t('tap')}
        teamName={teamDisplayName(TEAM_NAME_LISTS, team)}
        onPass={advance}
      />
    );
  }

  // Остальные состояния хода — пункты 6.3…6.7 плана. Заглушка держит
  // «Продолжить» главного экрана рабочим (LAUNCH-03).
  return (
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
  );
};

export default GameScreen;
