import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { EveningTitlesCard } from '@/components/game/evening-titles-card';
import { GameEndScreen } from '@/components/game/game-end-screen';
import { EveningScoreCard } from '@/components/main/evening-score-card';
import { isBlitzSkipped, teamDisplayName } from '@/game';
import type { Game, GameResult, Session } from '@/game';
import { useEveningTitleRows } from '@/hooks/use-evening-title-rows';
import { useTeamNameLists } from '@/hooks/use-team-names';

type NoteKey = 'friendshipNote' | 'friendshipSkipNote' | 'afterSkip' | 'afterBlitz' | 'afterFinal';

/** Чем кончилась партия: блиц, отказ от него (правила 1.34) или сам финал. */
const noteKeyOf = (game: Game, isFriendship: boolean): NoteKey => {
  if (isBlitzSkipped(game)) return isFriendship ? 'friendshipSkipNote' : 'afterSkip';
  if (isFriendship) return 'friendshipNote';

  return game.blitzRounds.length > 0 ? 'afterBlitz' : 'afterFinal';
};

type GameEndStepProps = {
  session: Session;
  game: Game;
  result: GameResult;
  onNextGame: () => void;
  onHome: () => void;
};

/** Конец партии (§14): собирает подписи — кто победил, счёт партии и вечера, звания. */
export const GameEndStep: FC<GameEndStepProps> = ({
  session,
  game,
  result,
  onNextGame,
  onHome,
}) => {
  const { t } = useTranslation('game-end');
  const { t: tMain } = useTranslation('main');
  const { t: tFinal } = useTranslation('final');
  const teamNames = useTeamNameLists();

  const first = teamDisplayName(teamNames, session.teams.FIRST);
  const second = teamDisplayName(teamNames, session.teams.SECOND);
  const isFriendship = result === 'FRIENDSHIP_WIN';
  const titleRows = useEveningTitleRows(session);

  // Имя — подлежащее: «Грозные Киты победили!», без склонения (§4).
  const headline = isFriendship
    ? t('friendship')
    : t('winner', { team: result === 'FIRST' ? first : second });
  const note = t(noteKeyOf(game, isFriendship));

  return (
    <GameEndScreen
      eveningScore={
        <EveningScoreCard
          firstName={first}
          firstWins={session.wins.FIRST}
          label={tMain('eveningScore')}
          secondName={second}
          secondWins={session.wins.SECOND}
          testID="game-end.evening-score"
        />
      }
      headline={headline}
      titles={
        titleRows.length === 0 ? null : (
          <EveningTitlesCard label={t('titles.label')} rows={titleRows} testID="game-end.titles" />
        )
      }
      homeLabel={t('home')}
      label={t('label')}
      nextGameLabel={t('nextGame')}
      note={note}
      score={{
        firstName: first,
        secondName: second,
        value: tFinal('score', {
          first: game.teamStates.FIRST.balance,
          second: game.teamStates.SECOND.balance,
        }),
      }}
      onHome={onHome}
      onNextGame={onNextGame}
    />
  );
};
