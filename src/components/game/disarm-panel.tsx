import type { FC } from 'react';
import { Text, View } from 'react-native';

import { DisarmPill } from '@/components/game/disarm-pill';
import { Chip } from '@/components/ui/chip';

/**
 * Что показывает зона разминирования под карточкой (правила 1.39): выбор —
 * строка порядка действий и кнопка; причина, по которой снимать нечего; или
 * уже снятая мина. Взаимоисключающие виды — поэтому union, а не пачка флагов.
 */
export type DisarmPanelContent =
  | {
      kind: 'pick';
      /**
       * Порядок действий — «коснись мины», «жми „Снять“»; null, когда
       * выбирать нельзя (не хватает очков): звать к касанию мёртвых мин незачем.
       */
      steps: readonly [string, string] | null;
      /** Причина или действие: «Снять за 1 очко», «Снять мину №2 · 1 очко», «Не хватает очков». */
      buttonLabel: string;
      isButtonDisabled: boolean;
      onDisarm: () => void;
    }
  | { kind: 'unavailable'; text: string; testID: string }
  | { kind: 'done'; text: string };

export type DisarmPanelProps = { content: DisarmPanelContent };

const STEP_NUMBERS = ['1', '2'] as const;

/**
 * Разминирование на экране объясняющего (§6 экран 2, EXPL-05…11).
 *
 * Мины выбирают на кольце вокруг слова (`mine-ring.tsx`), здесь — только то,
 * что под карточкой. Выбор в два касания: мина выделяется, снимает кнопка —
 * промах сжигает очко и единственное разминирование за ход. Порядок сказан
 * одной строкой с номерами над самой кнопкой: номера читаются раньше слов.
 */
export const DisarmPanel: FC<DisarmPanelProps> = ({ content }) => {
  if (content.kind === 'done') {
    return (
      <View className="items-center">
        <Chip label={content.text} testID="explainer.disarm-done" variant="dark" />
      </View>
    );
  }

  if (content.kind === 'unavailable') {
    return (
      <Text className="text-center font-body text-body-md text-cocoa" testID={content.testID}>
        {content.text}
      </Text>
    );
  }

  return (
    <View className="gap-2">
      {content.steps !== null && (
        <View
          className="flex-row items-center justify-center gap-1.5"
          testID="explainer.disarm-steps"
        >
          {content.steps.map((step, index) => (
            <View className="flex-row items-center gap-1.5" key={step}>
              <View className="h-5 w-5 items-center justify-center rounded-full bg-ink">
                <Text className="font-body-extrabold text-label text-butter">
                  {STEP_NUMBERS[index]}
                </Text>
              </View>
              <Text className="mr-1.5 font-body-bold text-body-sm text-cocoa">{step}</Text>
            </View>
          ))}
        </View>
      )}

      <DisarmPill
        isDisabled={content.isButtonDisabled}
        label={content.buttonLabel}
        onPress={content.onDisarm}
      />
    </View>
  );
};
