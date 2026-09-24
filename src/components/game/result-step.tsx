import { useState } from 'react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { ResultCorrectionLayer } from '@/components/game/result-correction-layer';
import type { ScoreRowData } from '@/components/game/score-row';
import { deltaLabel, turnResultCopy } from '@/components/game/turn-result-copy';
import { TurnResultScreen } from '@/components/game/turn-result-screen';
import { balanceAfterDelta, playerDisplayName, teamDisplayName } from '@/game';
import type {
  CorrectionError,
  FinishedTurn,
  Player,
  ResultCorrection,
  Team,
  TurnContext,
} from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type ResultStepProps = {
  /** Ход на итогах: исход, подрывы и начисления §8 — от него тон, кот и подписи. */
  turn: FinishedTurn;
  /** Вход правил для превью исправления — тот же, что у store. */
  context: TurnContext;
  explainingTeam: Team;
  miningTeam: Team;
  explainer: Player | null;
  /** Балансы на начало хода: к ним «Дальше» прибавит начисления. */
  explainingBalance: number;
  miningBalance: number;
  /** Что после этого хода (`nextStage`): от него подпись кнопки «Дальше». */
  next: ResultNext;
  onNext: () => void;
  /** Правила 1.24: исправить итог; null — исправлено, иначе причина отказа. */
  onCorrect: (correction: ResultCorrection) => CorrectionError | null;
};

/** Куда ведёт «Дальше»: следующий ход называет команду, остальное — этап партии. */
export type ResultNext =
  { kind: 'NEXT_TURN'; teamName: string } | { kind: 'FINAL_CHOICE' | 'BLITZ' | 'FINISHED' };

const NEXT_STAGE_KEY = {
  FINAL_CHOICE: 'nextFinal',
  BLITZ: 'nextBlitz',
  FINISHED: 'nextFinished',
} as const;

/**
 * Состояние `RESULT` автомата §15 (§6 экран 4, SCORE-01…12).
 *
 * Числа приходят готовыми: §8 посчитан в `src/game`, и пересчитывать их здесь
 * значило бы завести второй источник истины. Шаг раскладывает их по строкам,
 * спрашивает у исхода тон и тексты и открывает окно исправления. Исправленный
 * ход приходит из store новым `turn` — экран перерисовывается сам.
 */
export const ResultStep: FC<ResultStepProps> = ({
  turn,
  context,
  explainingTeam,
  miningTeam,
  explainer,
  explainingBalance,
  miningBalance,
  next,
  onNext,
  onCorrect,
}) => {
  const { t } = useTranslation('result');
  const { t: tExplainer } = useTranslation('explainer');
  const teamNames = useTeamNameLists();
  const [isCorrecting, setCorrecting] = useState(false);

  const explainingName = teamDisplayName(teamNames, explainingTeam);
  const miningName = teamDisplayName(teamNames, miningTeam);

  const copy = turnResultCopy(
    {
      outcome: turn.outcome,
      explainerName:
        explainer === null ? null : playerDisplayName(teamNames, explainingTeam.nounId, explainer),
      // §8: в EASY подрывов могло быть несколько — называем последний.
      hitBombWord: turn.hitBombWords[turn.hitBombWords.length - 1] ?? null,
      targetWord: turn.targetWord,
      tempoName: tExplainer(`tempo.options.${turn.tempo}`),
      pointsExplaining: turn.pointsExplaining,
      pointsMining: turn.pointsMining,
    },
    t,
  );

  // Баланс «стало» — тем же расчётом, что применит «Дальше» (§12: не ниже нуля).
  const rows: readonly ScoreRowData[] = [
    {
      teamName: explainingName,
      note: copy.explainingNote,
      delta: turn.pointsExplaining,
      deltaLabel: deltaLabel(turn.pointsExplaining, t),
      balance: balanceAfterDelta(explainingBalance, turn.pointsExplaining),
      testID: 'result.score-explaining',
    },
    {
      teamName: miningName,
      note: copy.miningNote,
      delta: turn.pointsMining,
      deltaLabel: deltaLabel(turn.pointsMining, t),
      balance: balanceAfterDelta(miningBalance, turn.pointsMining),
      testID: 'result.score-mining',
    },
  ];

  return (
    <>
      <TurnResultScreen
        catEmotion={copy.catEmotion}
        correctLabel={turn.isCorrected ? t('correct.linkAgain') : t('correct.link')}
        correctedTag={turn.isCorrected ? t('correct.tag') : null}
        headline={copy.headline}
        nextLabel={
          next.kind === 'NEXT_TURN'
            ? t('next', { team: next.teamName })
            : t(NEXT_STAGE_KEY[next.kind])
        }
        rows={rows}
        tone={copy.tone}
        verdict={copy.verdict}
        onCorrect={() => setCorrecting(true)}
        onNext={onNext}
      />

      {isCorrecting && (
        <ResultCorrectionLayer
          context={context}
          explainingBalance={explainingBalance}
          explainingTeamName={explainingName}
          miningBalance={miningBalance}
          miningTeamName={miningName}
          turn={turn}
          onApply={onCorrect}
          onClose={() => setCorrecting(false)}
        />
      )}
    </>
  );
};
