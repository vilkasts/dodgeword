import type { FC } from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FinalEntryScreen } from '@/components/game/final-entry-screen';
import type { FinalPick, FinalRule } from '@/components/game/final-entry-screen';
import { PrankIcon } from '@/components/game/prank-icon';
import { MineIcon } from '@/components/ui/mine-icon';
import { SVG_COLORS } from '@/components/ui/svg-colors';
import {
  GameConfig,
  bombHitPoints,
  finalChooserReason,
  minesForRound,
  otherTeam,
  teamDisplayName,
  wordPoints,
} from '@/game';
import type { FinalTwistId, Game, Session, TeamId } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type FinalEntryStepProps = {
  session: Session;
  game: Game;
  /** Кто выбирает порядок (§10 п.1) — уже вытянут при входе в финал. */
  chooser: TeamId;
  /** Подвох партии (§10 п.6) — тоже уже вытянут. */
  twist: FinalTwistId;
  onPick: (explainingFirst: TeamId) => void;
  onQuit: () => void;
};

const MARK_ICON_SIZE = 28;

/** Готовые testID: собирать их из идентификатора команды значило бы менять регистр в коде. */
const PICK_TEST_IDS: Record<TeamId, string> = {
  FIRST: 'final.btn-pick-first',
  SECOND: 'final.btn-pick-second',
};

/**
 * Вход в финал (§10 п.1, правила 1.30): собирает подписи — счёт, правила
 * раунда с числами из конфига, подвох и кто выбирает порядок. Числа не
 * зашиты в тексты: «Молния» и подрыв считаются теми же функциями, что и очки.
 */
export const FinalEntryStep: FC<FinalEntryStepProps> = ({
  session,
  game,
  chooser,
  twist,
  onPick,
  onQuit,
}) => {
  const { t } = useTranslation('final');
  const { t: tRound } = useTranslation('round');
  const { t: tMain } = useTranslation('main');
  const { t: tShop } = useTranslation('shop');
  const { t: tQuit } = useTranslation('quit');
  const { t: tExplainer } = useTranslation('explainer');
  const teamNames = useTeamNameLists();

  const nameOf = (team: TeamId): string => teamDisplayName(teamNames, session.teams[team]);
  const other = otherTeam(chooser);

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

  const twistText = ((): { name: string; description: string } => {
    switch (twist) {
      case 'MORE_MINES':
        return {
          name: t('twists.MORE_MINES.name', { count: GameConfig.finalTwistMines }),
          description: t('twists.MORE_MINES.description', { count: GameConfig.finalTwistMines }),
        };
      case 'BLIND_TEMPO':
        return {
          name: t('twists.BLIND_TEMPO.name'),
          description: t('twists.BLIND_TEMPO.description', {
            walk: tExplainer('tempo.options.NORMAL'),
          }),
        };
    }
  })();

  // Первой — кнопка самих выбирающих: «мы первые» — самое частое решение.
  const picks: readonly FinalPick[] = [
    { testID: PICK_TEST_IDS[chooser], label: t('pickSelf'), onPress: () => onPick(chooser) },
    {
      testID: PICK_TEST_IDS[other],
      label: t('pickOther', { team: nameOf(other) }),
      onPress: () => onPick(other),
    },
  ];

  return (
    <FinalEntryScreen
      chooserLine={t(`chooser.${finalChooserReason(game)}`, { team: nameOf(chooser) })}
      picks={picks}
      quitLabel={tQuit('confirm')}
      roundLabel={tRound('label', { round: game.round })}
      rules={rules}
      score={tMain('gameScore', {
        first: nameOf('FIRST'),
        firstScore: game.teamStates.FIRST.balance,
        second: nameOf('SECOND'),
        secondScore: game.teamStates.SECOND.balance,
      })}
      title={t('title')}
      twistDescription={twistText.description}
      twistLabel={t('twistLabel')}
      twistName={twistText.name}
      onQuit={onQuit}
    />
  );
};
