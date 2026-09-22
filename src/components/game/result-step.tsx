import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { turnResultCopy } from '@/components/game/turn-result-copy';
import { TurnResultScreen } from '@/components/game/turn-result-screen';
import type { TurnResultRow } from '@/components/game/turn-result-screen';
import { playerDisplayName, teamDisplayName } from '@/game';
import type { Player, Team, Tempo, TurnOutcome } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type ResultStepProps = {
  /** Чем кончился ход (§8): от него тон экрана, кот и все четыре подписи. */
  outcome: TurnOutcome;
  explainingTeam: Team;
  trappingTeam: Team;
  explainer: Player | null;
  /** Темп хода: в приговоре он объясняет, почему слово стоило столько. */
  tempo: Tempo;
  targetWord: string;
  /** §8: начисления уже посчитаны правилами — экран их только показывает. */
  pointsExplaining: number;
  pointsTrapping: number;
  explainingBalance: number;
  trappingBalance: number;
  /** Мина, на которой подорвались: в `EASY` — последняя из сработавших. */
  hitBombWord: string | null;
  /** Название команды, объясняющей в следующем ходу; null — ход был последним. */
  nextTeamName: string | null;
  onNext: () => void;
};

/**
 * Состояние `RESULT` автомата §15 (§6 экран 4, SCORE-01…05).
 *
 * Числа приходят готовыми: §8 посчитан в `src/game` ещё в момент события, и
 * пересчитывать их здесь значило бы завести второй источник истины. Шаг
 * только раскладывает их по строкам и спрашивает у исхода его тон и тексты.
 */
export const ResultStep: FC<ResultStepProps> = ({
  outcome,
  explainingTeam,
  trappingTeam,
  explainer,
  tempo,
  targetWord,
  pointsExplaining,
  pointsTrapping,
  explainingBalance,
  trappingBalance,
  hitBombWord,
  nextTeamName,
  onNext,
}) => {
  const { t } = useTranslation('result');
  const { t: tExplainer } = useTranslation('explainer');
  const teamNames = useTeamNameLists();

  const copy = turnResultCopy(
    {
      outcome,
      explainerName:
        explainer === null ? null : playerDisplayName(teamNames, explainingTeam.nounId, explainer),
      hitBombWord,
      targetWord,
      tempoName: tExplainer(`tempo.options.${tempo}`),
      pointsExplaining,
      pointsTrapping,
    },
    t,
  );

  /** «+1» и «±0» — знак и ноль пишутся по-разному в разных языках, поэтому из локали. */
  const deltaLabel = (delta: number): string =>
    delta === 0 ? t('deltaZero') : t('delta', { delta: delta > 0 ? `+${delta}` : String(delta) });

  const rows: readonly TurnResultRow[] = [
    {
      teamName: teamDisplayName(teamNames, explainingTeam),
      note: copy.explainingNote,
      delta: pointsExplaining,
      deltaLabel: deltaLabel(pointsExplaining),
      balance: explainingBalance,
      testID: 'result.score-explaining',
    },
    {
      teamName: teamDisplayName(teamNames, trappingTeam),
      note: copy.trappingNote,
      delta: pointsTrapping,
      deltaLabel: deltaLabel(pointsTrapping),
      balance: trappingBalance,
      testID: 'result.score-trapping',
    },
  ];

  return (
    <TurnResultScreen
      catMood={copy.catMood}
      headline={copy.headline}
      prop={copy.prop}
      nextLabel={nextTeamName === null ? t('nextFinal') : t('next', { team: nextTeamName })}
      rows={rows}
      tone={copy.tone}
      verdict={copy.verdict}
      onNext={onNext}
    />
  );
};
