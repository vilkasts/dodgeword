import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';

/**
 * Что показывает зона разминирования под карточкой (правила 1.40): выбор —
 * одна кнопка во всю ширину; причина, по которой снимать нечего; или
 * уже снятая мина. Взаимоисключающие виды — поэтому union, а не пачка флагов.
 */
export type DisarmPanelContent =
  | {
      kind: 'pick';
      /**
       * Подпись — инструкция, действие или причина: «Снять мину — выберите
       * мину», «Деактивировать №2 за 1 очко», «Не хватает очков: нужно 1».
       * Отдельной строки порядка действий нет (правила 1.40).
       */
      buttonLabel: string;
      isButtonDisabled: boolean;
      onDisarm: () => void;
    }
  | { kind: 'unavailable'; text: string; testID: string }
  | { kind: 'done'; text: string };

export type DisarmPanelProps = { content: DisarmPanelContent };

/**
 * Разминирование на экране объясняющего (§6 экран 2, EXPL-05…11).
 *
 * Мины выбирают на кольце вокруг слова (`mine-ring.tsx`), здесь — только то,
 * что под карточкой. Выбор в два касания: мина выделяется, снимает кнопка —
 * промах сжигает очко и единственное разминирование за ход. Порядок действий
 * сказан подписью самой кнопки; прежняя пилюля со строкой «① ② » (1.39) — мелкая
 * мишень, которой нужна подсказка, — отвергнута.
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
    <Button
      isDisabled={content.isButtonDisabled}
      label={content.buttonLabel}
      testID="explainer.btn-disarm"
      variant="secondary"
      onPress={content.onDisarm}
    />
  );
};
