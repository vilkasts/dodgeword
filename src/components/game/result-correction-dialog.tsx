import type { FC } from 'react';
import { Text, View } from 'react-native';

import { CorrectionMine } from '@/components/game/correction-mine';
import { CorrectionOption } from '@/components/game/correction-option';
import { ScoreRow } from '@/components/game/score-row';
import type { ScoreRowData } from '@/components/game/score-row';
import { Button } from '@/components/ui/button';
import { ModalCard } from '@/components/ui/modal-card';
import type { TurnOutcome } from '@/game';

export type CorrectionOutcomeView = {
  outcome: TurnOutcome;
  label: string;
  isSelected: boolean;
};

export type CorrectionMineView = {
  word: string;
  number: number;
  label: string;
  accessibilityLabel: string;
  isHit: boolean;
  isDisarmed: boolean;
};

type ResultCorrectionDialogProps = {
  title: string;
  note: string;
  outcomeLabel: string;
  outcomes: readonly CorrectionOutcomeView[];
  /** Подпись раздела мин; null — мины не выбираются (исход без подрыва). */
  minesLabel: string | null;
  mines: readonly CorrectionMineView[];
  previewLabel: string;
  /** Что станет со счётом обеих команд при этом выборе. */
  preview: readonly ScoreRowData[];
  /** «Исправить итог» или причина, по которой нельзя («Так и было»). */
  applyLabel: string;
  canApply: boolean;
  closeLabel: string;
  onOutcome: (outcome: TurnOutcome) => void;
  onMine: (word: string) => void;
  onApply: () => void;
  onClose: () => void;
};

const TEST_ID = 'result.correct-dialog';

/** testID вариантов — по таблице SCENARIOS, а не преобразованием идентификатора. */
const OUTCOME_TEST_ID: Record<TurnOutcome, string> = {
  GUESSED: 'result.correct-outcome-guessed',
  TIMEOUT: 'result.correct-outcome-timeout',
  ANSWERS_OUT: 'result.correct-outcome-answers-out',
  BOMB_HIT: 'result.correct-outcome-bomb-hit',
};

/** Ярлык раздела — тем же набором, что «Темп» и «Разминирование» у объясняющего. */
const SectionLabel: FC<{ label: string }> = ({ label }) => (
  <Text className="font-body-extrabold text-label uppercase text-cocoa">{label}</Text>
);

/**
 * Окно «Что было на самом деле?» (§6 экран 4, правила 1.24, SCORE-08…12).
 * Выбирается исход и мины, а не очки: превью показывает, что посчитает §8.
 * Отказ — крестик и касание мимо; единственная кнопка всегда значит «да».
 */
export const ResultCorrectionDialog: FC<ResultCorrectionDialogProps> = ({
  title,
  note,
  outcomeLabel,
  outcomes,
  minesLabel,
  mines,
  previewLabel,
  preview,
  applyLabel,
  canApply,
  closeLabel,
  onOutcome,
  onMine,
  onApply,
  onClose,
}) => (
  <ModalCard closeLabel={closeLabel} testID={TEST_ID} onClose={onClose}>
    {/* Отступ справа — под крестик, иначе заголовок уезжает ему под ноги. */}
    <View className="gap-1 pr-12">
      <Text className="font-display text-display-sm text-ink">{title}</Text>
      <Text className="font-body text-body-sm text-cocoa">{note}</Text>
    </View>

    <View className="gap-2">
      <SectionLabel label={outcomeLabel} />
      {outcomes.map((option) => (
        <CorrectionOption
          isSelected={option.isSelected}
          key={option.outcome}
          label={option.label}
          testID={OUTCOME_TEST_ID[option.outcome]}
          onPress={() => onOutcome(option.outcome)}
        />
      ))}
    </View>

    {minesLabel !== null && (
      <View className="gap-2">
        <SectionLabel label={minesLabel} />
        <View className="flex-row flex-wrap gap-2">
          {mines.map((mine) => (
            <CorrectionMine
              accessibilityLabel={mine.accessibilityLabel}
              isDisarmed={mine.isDisarmed}
              isHit={mine.isHit}
              key={mine.word}
              label={mine.label}
              testID={`result.correct-mine-${mine.number}`}
              onPress={() => onMine(mine.word)}
            />
          ))}
        </View>
      </View>
    )}

    <View
      className="gap-2 rounded-2xl border-2 border-ink bg-card px-4 py-3"
      testID="result.correct-preview"
    >
      <SectionLabel label={previewLabel} />
      {preview.map((row) => (
        <ScoreRow key={row.testID} {...row} />
      ))}
    </View>

    <Button
      isDisabled={!canApply}
      label={applyLabel}
      testID="result.correct-apply"
      onPress={onApply}
    />
  </ModalCard>
);
