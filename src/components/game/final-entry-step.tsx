import type { FC } from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FinalEntryScreen } from '@/components/game/final-entry-screen';
import type { FinalRule } from '@/components/game/final-entry-screen';
import { PrankIcon } from '@/components/game/prank-icon';
import { MineIcon } from '@/components/ui/mine-icon';
import { SVG_COLORS } from '@/components/ui/svg-colors';
import { GameConfig, bombHitPoints, minesForRound, teamDisplayName, wordPoints } from '@/game';
import type { FinalTwistId, Game, Session, TeamId } from '@/game';
import { useFinalTwistText } from '@/hooks/use-final-twist';
import { useTeamNameLists } from '@/hooks/use-team-names';

type FinalEntryStepProps = {
  session: Session;
  game: Game;
  /** Подвох партии (§10 п.6) — тоже уже вытянут. */
  twist: FinalTwistId;
  onStart: () => void;
  onQuit: () => void;
};

const MARK_ICON_SIZE = 28;

/**
 * Вход в финал (§10 п.1, правила 1.30–1.31): собирает подписи — счёт, правила
 * раунда с числами из конфига и подвох. Числа не
 * зашиты в тексты: «Молния» и подрыв считаются теми же функциями, что и очки.
 */
export const FinalEntryStep: FC<FinalEntryStepProps> = ({
  session,
  game,
  twist,
  onStart,
  onQuit,
}) => {
  const { t } = useTranslation('final');
  const { t: tShop } = useTranslation('shop');
  const { t: tQuit } = useTranslation('quit');
  const { t: tExplainer } = useTranslation('explainer');
  const teamNames = useTeamNameLists();

  const nameOf = (team: TeamId): string => teamDisplayName(teamNames, session.teams[team]);

  // Норма мин без подвоха: «Мин +2» сам называет свою прибавку ниже.
  const rules: readonly FinalRule[] = [
    {
      key: 'price',
      mark: (
        <Text className="font-display text-display-sm text-tomato-deep">
          {tExplainer('tempo.multiplier', { value: GameConfig.finalWordMultiplier })}
        </Text>
      ),
      text: t('rules.price', {
        lightning: tShop('points', { count: wordPoints('LIGHTNING', true) }),
        bomb: tShop('points', { count: bombHitPoints(true) }),
      }),
    },
    {
      key: 'noHands',
      mark: <PrankIcon id="NO_HANDS" size={MARK_ICON_SIZE} />,
      text: t('rules.noHands'),
    },
    {
      key: 'mines',
      mark: <MineIcon fill={SVG_COLORS.blast} size={MARK_ICON_SIZE} stroke={SVG_COLORS.ink} />,
      text: t('rules.mines', { count: minesForRound(game.round, game.gameMode, null) }),
    },
  ];

  const twistText = useFinalTwistText()(twist);

  return (
    <FinalEntryScreen
      quitLabel={tQuit('confirm')}
      roundLabel={t('roundLabel')}
      rules={rules}
      score={{
        firstName: nameOf('FIRST'),
        secondName: nameOf('SECOND'),
        firstAnimalId: session.teams.FIRST.nounId,
        secondAnimalId: session.teams.SECOND.nounId,
        value: t('score', {
          first: game.teamStates.FIRST.balance,
          second: game.teamStates.SECOND.balance,
        }),
      }}
      // Кнопка называет, кто ходит: порядок тот же, что весь вечер (правила 1.31).
      startLabel={t('start', { team: nameOf(game.firstTeam) })}
      title={t('title')}
      twistDescription={twistText.description}
      twistLabel={t('twistLabel')}
      twistName={twistText.name}
      onQuit={onQuit}
      onStart={onStart}
    />
  );
};
