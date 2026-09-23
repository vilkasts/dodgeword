import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { PauseScreen } from '@/components/game/pause-screen';
import { phoneHolder, playerDisplayName, teamDisplayName } from '@/game';
import type { Game, Session } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type PauseStepProps = {
  session: Session;
  game: Game;
  onResume: () => void;
  onBack: () => void;
};

/** Экран паузы (правила 1.23): собирает подписи — кто держит телефон, счёт, раунд. */
export const PauseStep: FC<PauseStepProps> = ({ session, game, onResume, onBack }) => {
  const { t } = useTranslation('pause');
  const { t: tRound } = useTranslation('round');
  const { t: tMain } = useTranslation('main');
  const teamNames = useTeamNameLists();

  const holder = game.currentTurn === null ? null : phoneHolder(game.currentTurn);
  const holderTeam = holder === null ? null : session.teams[holder.team];
  const holderPlayer =
    holder === null || holderTeam === null || holder.explainer === null
      ? null
      : (holderTeam.players.find((player) => player.number === holder.explainer) ?? null);

  const phoneLine = (() => {
    if (holderTeam === null) return t('phoneToAll');

    const team = teamDisplayName(teamNames, holderTeam);

    if (holderPlayer === null) return t('phoneToTeam', { team });

    return t('phoneToExplainer', {
      team,
      player: playerDisplayName(teamNames, holderTeam.nounId, holderPlayer),
    });
  })();

  return (
    <PauseScreen
      backLabel={t('back')}
      note={t('note')}
      phoneLine={phoneLine}
      resumeLabel={t('resume')}
      roundLabel={tRound('label', { round: game.round })}
      score={tMain('gameScore', {
        first: teamDisplayName(teamNames, session.teams.FIRST),
        firstScore: game.teamStates.FIRST.balance,
        second: teamDisplayName(teamNames, session.teams.SECOND),
        secondScore: game.teamStates.SECOND.balance,
      })}
      title={t('title')}
      onBack={onBack}
      onResume={onResume}
    />
  );
};
