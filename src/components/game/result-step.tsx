import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { TurnResultScreen } from '@/components/game/turn-result-screen';
import type { TurnResultRow } from '@/components/game/turn-result-screen';
import { playerDisplayName, teamDisplayName } from '@/game';
import type { Player, Team } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type ResultStepProps = {
  explainingTeam: Team;
  trappingTeam: Team;
  explainer: Player | null;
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
 * Состояние `RESULT` автомата §15 — исход `BOMB_HIT` (§6 экран 4, SCORE-03).
 *
 * Числа приходят готовыми: §8 посчитан в `src/game` ещё в момент события, и
 * пересчитывать их здесь значило бы завести второй источник истины.
 */
export const ResultStep: FC<ResultStepProps> = ({
  explainingTeam,
  trappingTeam,
  explainer,
  pointsExplaining,
  pointsTrapping,
  explainingBalance,
  trappingBalance,
  hitBombWord,
  nextTeamName,
  onNext,
}) => {
  const { t } = useTranslation('result');
  const teamNames = useTeamNameLists();

  const explainerName =
    explainer === null ? null : playerDisplayName(teamNames, explainingTeam.nounId, explainer);
  /** «+1» и «±0» — знак и ноль пишутся по-разному в разных языках, поэтому из локали. */
  const deltaLabel = (delta: number): string =>
    delta === 0 ? t('deltaZero') : t('delta', { delta: delta > 0 ? `+${delta}` : String(delta) });

  const rows: readonly TurnResultRow[] = [
    {
      teamName: teamDisplayName(teamNames, explainingTeam),
      note: t('bombHit.explainingNote'),
      delta: pointsExplaining,
      deltaLabel: deltaLabel(pointsExplaining),
      balance: explainingBalance,
      testID: 'result.score-explaining',
    },
    {
      teamName: teamDisplayName(teamNames, trappingTeam),
      note: t('bombHit.trappingNote'),
      delta: pointsTrapping,
      deltaLabel: deltaLabel(pointsTrapping),
      balance: trappingBalance,
      testID: 'result.score-trapping',
    },
  ];

  return (
    <TurnResultScreen
      headline={t('bombHit.headline')}
      nextLabel={nextTeamName === null ? t('nextFinal') : t('next', { team: nextTeamName })}
      rows={rows}
      verdict={
        hitBombWord === null
          ? t('bombHit.verdictUnknown')
          : explainerName === null
            ? t('bombHit.verdictTeam', { word: hitBombWord })
            : t('bombHit.verdict', { player: explainerName, word: hitBombWord })
      }
      onNext={onNext}
    />
  );
};
