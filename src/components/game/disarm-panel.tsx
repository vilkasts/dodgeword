import type { FC } from 'react';
import { Text } from 'react-native';

import { Button } from '@/components/ui/button';

/**
 * Что показывает зона разминирования под карточкой (правила 1.41): одна
 * кнопка во всю ширину — выбор, причина отказа или уже снятая мина (тогда она
 * неактивна и так и подписана); либо строка, почему снимать нечего.
 * Взаимоисключающие виды — поэтому union, а не пачка флагов.
 */
export type DisarmPanelContent =
  | {
      kind: 'button';
      /**
       * Подпись — инструкция, действие, причина или итог: «Снять мину —
       * выберите мину», «Деактивировать №2 за 1 очко», «Не хватает очков:
       * нужно 1», «Мина №2 деактивирована». Отдельной строки порядка и бейджа
       * «снята» нет (правила 1.40, 1.41).
       */
      buttonLabel: string;
      isButtonDisabled: boolean;
      onDisarm: () => void;
    }
  | { kind: 'unavailable'; text: string; testID: string };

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
