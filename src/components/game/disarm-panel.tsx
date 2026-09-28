import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';

/**
 * Что показывает панель (правила 1.18): выбор мины, причина, по которой
 * выбирать нечего (мин нет, мина последняя), или уже снятая мина.
 * Взаимоисключающие виды — поэтому union, а не пачка флагов.
 */
export type DisarmPanelContent =
  | {
      // Мины выбирают на кольце вокруг слова (правила 1.39, `mine-ring.tsx`);
      // здесь остаётся только кнопка.
      kind: 'pick';
      /** Причина или действие — «Сначала выбери мину», «Снять мину №2 за 1 очко». */
      buttonLabel: string;
      isButtonDisabled: boolean;
      onDisarm: () => void;
    }
  | { kind: 'unavailable'; text: string; testID: string }
  | { kind: 'done'; text: string };

export type DisarmPanelProps = {
  label: string;
  /** Как пользоваться: сначала мина, потом кнопка — ошибка стоит очка. */
  note: string;
  content: DisarmPanelContent;
};

/**
 * Разминирование на экране объясняющего (§6 экран 2, EXPL-05…08).
 *
 * Выбор в два касания: мина выделяется, снимает кнопка. Мишени маленькие, а
 * промах сжигает очко и единственное разминирование за ход, — поэтому
 * необратимое действие отдано крупной кнопке, а не плитке.
 */
export const DisarmPanel: FC<DisarmPanelProps> = ({ label, note, content }) => (
  <View className="gap-2">
    <View className="gap-0.5">
      <Text className="font-body-extrabold text-label uppercase text-cocoa">{label}</Text>
      {content.kind === 'pick' && <Text className="font-body text-body-sm text-cocoa">{note}</Text>}
    </View>

    {content.kind === 'unavailable' && (
      <Text className="font-body text-body-md text-cocoa" testID={content.testID}>
        {content.text}
      </Text>
    )}

    {content.kind === 'done' && (
      // Снятая мина — на подложке опасности: она из того же семейства, что
      // бомбы и таймеры, просто эта уже не взорвётся. Слова нет — правила 1.18.
      <View className="rounded-card border-2 border-ink bg-blast px-4 py-3">
        <Text
          className="text-center font-body-extrabold text-body-lg text-tomato-deep"
          testID="explainer.disarm-done"
        >
          {content.text}
        </Text>
      </View>
    )}

    {content.kind === 'pick' && (
      <Button
        isDisabled={content.isButtonDisabled}
        label={content.buttonLabel}
        testID="explainer.btn-disarm"
        variant="secondary"
        onPress={content.onDisarm}
      />
    )}
  </View>
);
