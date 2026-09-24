import { useState } from 'react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';

import { ResultCorrectionDialog } from '@/components/game/result-correction-dialog';
import type { CorrectionMineView } from '@/components/game/result-correction-dialog';
import type { ScoreRowData } from '@/components/game/score-row';
import { deltaLabel } from '@/components/game/turn-result-copy';
import {
  balanceAfterDelta,
  chooseCorrectionOutcome,
  correctTurnResult,
  correctionMinePick,
  correctionOutcomes,
  currentCorrection,
  toggleCorrectionMine,
} from '@/game';
import type { CorrectionError, FinishedTurn, ResultCorrection, TurnContext } from '@/game';

type ResultCorrectionLayerProps = {
  turn: FinishedTurn;
  /** Тот же вход, что у store (`turnContext`): превью и исправление считают одинаково. */
  context: TurnContext;
  explainingTeamName: string;
  miningTeamName: string;
  explainingBalance: number;
  miningBalance: number;
  /** Действие store; null — исправлено, иначе причина отказа. */
  onApply: (correction: ResultCorrection) => CorrectionError | null;
  onClose: () => void;
};

/**
 * Окно исправления итога с его состоянием (§6 экран 4, правила 1.24).
 *
 * Выбор живёт здесь, а не в store: до «Исправить итог» он ничего не значит
 * для правил. Монтируется при открытии, поэтому каждый раз начинает с
 * нынешнего итога хода. Превью — тот же `correctTurnResult`, что вызовет
 * store: экран не может пообещать другое число.
 */
export const ResultCorrectionLayer: FC<ResultCorrectionLayerProps> = ({
  turn,
  context,
  explainingTeamName,
  miningTeamName,
  explainingBalance,
  miningBalance,
  onApply,
  onClose,
}) => {
  const { t } = useTranslation('result');
  const [correction, setCorrection] = useState<ResultCorrection>(() => currentCorrection(turn));
  // Отказ store (например, партию поставили на паузу) — на кнопке, а не молча.
  const [refusal, setRefusal] = useState<CorrectionError | null>(null);

  const { gameMode } = context;
  const check = correctTurnResult(turn, correction, context);
  const previewTurn = check.isAllowed ? check.turn : turn;
  const error = refusal ?? (check.isAllowed ? null : check.error);
  const minePick = correctionMinePick(turn, correction, gameMode);

  const preview: readonly ScoreRowData[] = [
    {
      teamName: explainingTeamName,
      delta: previewTurn.pointsExplaining,
      deltaLabel: deltaLabel(previewTurn.pointsExplaining, t),
      balance: balanceAfterDelta(explainingBalance, previewTurn.pointsExplaining),
      testID: 'result.correct-preview-explaining',
    },
    {
      teamName: miningTeamName,
      delta: previewTurn.pointsMining,
      deltaLabel: deltaLabel(previewTurn.pointsMining, t),
      balance: balanceAfterDelta(miningBalance, previewTurn.pointsMining),
      testID: 'result.correct-preview-mining',
    },
  ];

  const mines: readonly CorrectionMineView[] = turn.bombWords.map((word, index) => ({
    word,
    number: index + 1,
    label: t('correct.mine', { number: index + 1, word }),
    accessibilityLabel:
      index === turn.disarmedBombIndex
        ? t('correct.mineDisarmed', { number: index + 1 })
        : t('correct.mine', { number: index + 1, word }),
    isHit: correction.hitBombWords.includes(word),
    isDisarmed: index === turn.disarmedBombIndex,
  }));

  const change = (next: ResultCorrection): void => {
    setRefusal(null);
    setCorrection(next);
  };

  const apply = (): void => {
    const result = onApply(correction);

    if (result === null) {
      onClose();
      return;
    }

    setRefusal(result);
  };

  return (
    <ResultCorrectionDialog
      applyLabel={error === null ? t('correct.apply') : t(`correct.errors.${error}`)}
      canApply={error === null}
      closeLabel={t('correct.close')}
      mines={mines}
      minesLabel={
        minePick === 'NONE'
          ? null
          : t(minePick === 'SINGLE' ? 'correct.mineSingleLabel' : 'correct.mineMultiLabel')
      }
      note={t('correct.note')}
      outcomeLabel={t('correct.outcomeLabel')}
      outcomes={correctionOutcomes(turn, gameMode).map((outcome) => ({
        outcome,
        label: t(`correct.outcomes.${outcome}`),
        isSelected: outcome === correction.outcome,
      }))}
      preview={preview}
      previewLabel={t('correct.previewLabel')}
      title={t('correct.title')}
      onApply={apply}
      onClose={onClose}
      onMine={(word) => change(toggleCorrectionMine(correction, word, gameMode))}
      onOutcome={(outcome) => change(chooseCorrectionOutcome(turn, correction, outcome, gameMode))}
    />
  );
};
