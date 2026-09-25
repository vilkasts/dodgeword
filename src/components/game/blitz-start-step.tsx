import { useState } from 'react';
import type { FC } from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BlitzStartScreen } from '@/components/game/blitz-start-screen';
import type { RoundRule } from '@/components/game/round-rules';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MineIcon } from '@/components/ui/mine-icon';
import { SVG_COLORS } from '@/components/ui/svg-colors';
import {
  GameConfig,
  blitzStake,
  canSkipBlitz,
  otherTeam,
  skipBlitzResult,
  teamDisplayName,
} from '@/game';
import type { Game, Session, TeamId } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type BlitzStartStepProps = {
  session: Session;
  game: Game;
  team: TeamId;
  playerName: string;
  onStart: () => void;
  onSkipBlitz: () => void;
  onQuit: () => void;
};

const MARK_ICON_SIZE = 28;

/**
 * Блиц до «Начали» (§11, правила 1.34): что на кону, правила с числами из
 * конфига и отказ от блица. Отказ необратим и решает исход партии — поэтому
 * окно подтверждения (CLAUDE.md: диалог оправдывает цена ошибки).
 */
export const BlitzStartStep: FC<BlitzStartStepProps> = ({
  session,
  game,
  team,
  playerName,
  onStart,
  onSkipBlitz,
  onQuit,
}) => {
  const { t } = useTranslation('blitz');
  const { t: tFinal } = useTranslation('final');
  const { t: tQuit } = useTranslation('quit');
  const teamNames = useTeamNameLists();
  const [isSkipAsked, setSkipAsked] = useState(false);

  const nameOf = (id: TeamId): string => teamDisplayName(teamNames, session.teams[id]);
  const { FIRST, SECOND } = game.teamStates;
  const score = tFinal('score', { first: FIRST.balance, second: SECOND.balance });
  const stake = blitzStake(game);
  const subtitle =
    stake.kind === 'GAP'
      ? t('subtitleGap', {
          gap: stake.gap,
          leader: nameOf(stake.leader),
          trailer: nameOf(otherTeam(stake.leader)),
        })
      : t(`subtitle${stake.kind}`);

  // Окно называет тот же итог, что запишет store (`skipBlitz`).
  const skipResult = skipBlitzResult(game);

  const markClass = 'font-display text-display-sm text-tomato-deep';
  const rules: readonly RoundRule[] = [
    {
      key: 'time',
      mark: <Text className={markClass}>{GameConfig.blitzDurationSec}</Text>,
      text: t('rules.time'),
    },
    {
      key: 'words',
      mark: <Text className={markClass}>{GameConfig.blitzWordsMax}</Text>,
      text: t('rules.words'),
    },
    {
      key: 'points',
      mark: (
        <Text className={markClass}>
          {t('rules.pointsMark', { points: GameConfig.blitzWordPoints })}
        </Text>
      ),
      text: t('rules.points'),
    },
    {
      key: 'noMines',
      mark: <MineIcon fill={SVG_COLORS.blast} size={MARK_ICON_SIZE} stroke={SVG_COLORS.ink} />,
      text: t('rules.noMines'),
    },
  ];

  return (
    <>
      <BlitzStartScreen
        explainsLine={t('explains', { team: nameOf(team), player: playerName })}
        headline={t('headline')}
        label={t('label')}
        passNote={t('passNote')}
        quitLabel={tQuit('confirm')}
        rules={rules}
        score={{ firstName: nameOf('FIRST'), secondName: nameOf('SECOND'), value: score }}
        skipLabel={canSkipBlitz(game) ? t('skipBlitz') : null}
        startLabel={t('start')}
        subtitle={subtitle}
        title={t('title')}
        onQuit={onQuit}
        onSkip={() => setSkipAsked(true)}
        onStart={onStart}
      />
      {isSkipAsked && (
        <ConfirmDialog
          closeLabel={t('skipConfirm.close')}
          confirmLabel={t('skipConfirm.confirm')}
          note={
            skipResult === 'FRIENDSHIP_WIN'
              ? t('skipConfirm.noteTie')
              : t('skipConfirm.noteWin', { team: nameOf(skipResult), score })
          }
          testID="blitz.skip-dialog"
          title={t('skipConfirm.title')}
          onClose={() => setSkipAsked(false)}
          onConfirm={() => {
            setSkipAsked(false);
            onSkipBlitz();
          }}
        />
      )}
    </>
  );
};
