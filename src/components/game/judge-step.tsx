import type { FC } from 'react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { JudgeScreen } from '@/components/game/judge-screen';
import type { JudgeBombWord } from '@/components/game/judge-screen';
import { GameConfig, playerDisplayName, teamDisplayName } from '@/game';
import type { ActiveCurse, Player, Team, Tempo } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useTimer } from '@/hooks/use-timer';

type JudgeStepProps = {
  /** §6: телефон вернулся к ловушечной команде — она и судит. */
  trappingTeam: Team;
  explainingTeam: Team;
  explainer: Player | null;
  round: number;
  /** Темп, который выбрал объясняющий: от него длительность хода. */
  tempo: Tempo;
  targetWord: string;
  /** Мины без снятой разминированием — её вычеркнул автомат хода (§6). */
  bombWords: readonly string[];
  /** §8, EASY: уже сработавшие мины; в остальных режимах список всегда пуст. */
  hitBombWords: readonly string[];
  activeCurse: ActiveCurse | null;
  /** Идёт ли ход: `RUNNING` против `JUDGE_SETUP` (§15). */
  isRunning: boolean;
  /** Момент истечения таймера темпа; null — ход ещё не начали. */
  deadlineAt: number | null;
  onStart: () => void;
  onGuessed: () => void;
  onHitBomb: (bombWord: string) => void;
  /** JUDGE-06: время вышло — ход завершается сам. */
  onExpire: () => void;
  onQuit: () => void;
};

/**
 * Состояния `JUDGE_SETUP` и `RUNNING` автомата §15 на одном экране (§6 экран 3).
 *
 * Разделять их незачем: до «Старта» и после на экране одно и то же — слово,
 * мины и таймер, — меняется только то, идёт ли отсчёт и живы ли кнопки мин.
 */
export const JudgeStep: FC<JudgeStepProps> = ({
  trappingTeam,
  explainingTeam,
  explainer,
  round,
  tempo,
  targetWord,
  bombWords,
  hitBombWords,
  activeCurse,
  isRunning,
  deadlineAt,
  onStart,
  onGuessed,
  onHitBomb,
  onExpire,
  onQuit,
}) => {
  const { t } = useTranslation('judge');
  const { t: tShop } = useTranslation('shop');
  const { t: tExplainer } = useTranslation('explainer');
  const { t: tQuit } = useTranslation('quit');
  const teamNames = useTeamNameLists();

  // Стабильная обёртка: хук держит ссылку на колбэк сам, и таймер не
  // перезапускается на каждую перерисовку экрана.
  const { remainingSec } = useTimer({
    deadlineAt,
    onExpire: useCallback(() => onExpire(), [onExpire]),
  });

  const explainerName =
    explainer === null ? null : playerDisplayName(teamNames, explainingTeam.nounId, explainer);
  // До старта полоса стоит полной: место под таймер занято, но отсчёта нет.
  const totalSec = GameConfig.tempo[tempo].durationSec;
  const bombs: readonly JudgeBombWord[] = bombWords.map((word) => ({
    word,
    isHit: hitBombWords.includes(word),
  }));

  return (
    <JudgeScreen
      bombWords={bombs}
      // До старта ярлык не зовёт нажимать: нажимать ещё нечего и не на что.
      bombWordsLabel={isRunning ? t('bombWordsLabel') : t('bombWordsLabelIdle')}
      curse={
        activeCurse === null
          ? null
          : {
              label: t('curseLabel'),
              name: tShop(`curses.${activeCurse.curse.id}.name`),
              description: tShop(`curses.${activeCurse.curse.id}.description`),
            }
      }
      emptyLabel={t('bombWordsEmpty')}
      explainerLabel={
        explainerName === null ? t('explainsTeam') : t('explains', { player: explainerName })
      }
      guessedLabel={t('guessed')}
      isRunning={isRunning}
      judgingLabel={t('judging', { team: teamDisplayName(teamNames, trappingTeam) })}
      quitLabel={tQuit('confirm')}
      roundLabel={t('roundLabel', { round })}
      secretLabel={t('secret')}
      startLabel={t('start')}
      targetWord={targetWord}
      tempoLabel={t('tempoChip', {
        tempo: tExplainer(`tempo.options.${tempo}`),
        seconds: totalSec,
      })}
      timer={{ remainingSec: deadlineAt === null ? totalSec : remainingSec, totalSec }}
      wordLabel={t('wordLabel')}
      onGuessed={onGuessed}
      onHitBomb={onHitBomb}
      onQuit={onQuit}
      onStart={onStart}
    />
  );
};
