import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { HandoverScreen } from '@/components/game/handover-screen';
import { playerDisplayName, teamDisplayName } from '@/game';
import type { Team } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type HandoverStepProps = {
  /** Кому едет телефон: объясняющая команда или ловушечная (§6). */
  team: Team;
  /** Номер объясняющего; null — заслонка перед судьёй, там адресат вся команда. */
  explainerNumber: number | null;
  onPass: () => void;
};

/** Состояния `HANDOVER_TO_*` автомата §15 (HAND-01/02). */
export const HandoverStep: FC<HandoverStepProps> = ({ team, explainerNumber, onPass }) => {
  const teamNames = useTeamNameLists();
  const { t } = useTranslation('handover');

  const explainer = team.players.find((player) => player.number === explainerNumber) ?? null;

  return (
    <HandoverScreen
      explainerLine={
        explainer === null
          ? null
          : t('explains', { player: playerDisplayName(teamNames, team.nounId, explainer) })
      }
      note={explainer === null ? t('noteJudge') : t('noteExplainer')}
      passToLabel={t('passTo')}
      tapLabel={t('tap')}
      teamName={teamDisplayName(teamNames, team)}
      onPass={onPass}
    />
  );
};
