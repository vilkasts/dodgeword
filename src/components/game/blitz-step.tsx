import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { BlitzStartScreen } from '@/components/game/blitz-start-screen';
import { BlitzTurnScreen } from '@/components/game/blitz-turn-screen';
import {
  GameConfig,
  blitzDeadlineAt,
  blitzScore,
  blitzStake,
  playerDisplayName,
  teamDisplayName,
} from '@/game';
import type { BlitzTurn, Game, Session } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useTimer } from '@/hooks/use-timer';

type BlitzStepProps = {
  session: Session;
  game: Game;
  turn: BlitzTurn;
  onStart: () => void;
  onResolve: (isGuessed: boolean) => void;
  onNext: () => void;
  onQuit: () => void;
};

/**
 * Блиц (§11, правила 1.28): до «Начали» — что на кону и чей ход, потом слова.
 * Кончился ли ход — вопрос к таймеру и к слову на экране, а не событие
 * (CLAUDE.md «Expiry is a question»): истёк отсчёт или слова больше нет.
 */
export const BlitzStep: FC<BlitzStepProps> = ({
  session,
  game,
  turn,
  onStart,
  onResolve,
  onNext,
  onQuit,
}) => {
  const { t } = useTranslation('blitz');
  const { t: tMain } = useTranslation('main');
  const { t: tQuit } = useTranslation('quit');
  const teamNames = useTeamNameLists();
  const { remainingSec, isExpired } = useTimer({
    deadlineAt: blitzDeadlineAt(turn),
    frozenAt: game.pausedAt,
  });

  const team = session.teams[turn.team];
  const teamName = teamDisplayName(teamNames, team);
  const player = team.players.find((item) => item.number === turn.explainer);
  const playerName = player === undefined ? '' : playerDisplayName(teamNames, team.nounId, player);

  if (turn.startedAt === null) {
    const stake = blitzStake(game);

    return (
      <BlitzStartScreen
        explainsLine={t('explains', { team: teamName, player: playerName })}
        label={t('label')}
        passNote={t('passNote')}
        quitLabel={tQuit('confirm')}
        score={tMain('gameScore', {
          first: teamDisplayName(teamNames, session.teams.FIRST),
          firstScore: game.teamStates.FIRST.balance,
          second: teamDisplayName(teamNames, session.teams.SECOND),
          secondScore: game.teamStates.SECOND.balance,
        })}
        startLabel={t('start')}
        subtitle={
          stake.kind === 'GAP' ? t('subtitleGap', { gap: stake.gap }) : t(`subtitle${stake.kind}`)
        }
        title={t('title')}
        onQuit={onQuit}
        onStart={onStart}
      />
    );
  }

  const isOver = isExpired || turn.currentWord === null;
  const isAllWords = turn.shownWords.length >= GameConfig.blitzWordsMax;

  return (
    <BlitzTurnScreen
      counter={t('counter', {
        current: turn.shownWords.length + 1,
        total: GameConfig.blitzWordsMax,
      })}
      guessedLabel={t('guessed')}
      label={t('label')}
      over={
        isOver
          ? {
              title: isAllWords ? t('wordsOut') : t('timeUp'),
              score: t('turnResult', { team: teamName, count: blitzScore(turn) }),
              nextLabel: t('next'),
            }
          : null
      }
      quitLabel={tQuit('confirm')}
      skipLabel={t('skip')}
      timer={{ remainingSec, totalSec: GameConfig.blitzDurationSec }}
      title={t('turnTitle', { player: playerName })}
      turnScore={t('turnScore', { count: blitzScore(turn) })}
      word={turn.currentWord}
      wordLabel={t('wordLabel')}
      onGuessed={() => onResolve(true)}
      onNext={onNext}
      onQuit={onQuit}
      onSkip={() => onResolve(false)}
    />
  );
};
