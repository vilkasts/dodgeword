import type { FC } from 'react';
import { Text, View } from 'react-native';

import { DisarmMine } from '@/components/game/disarm-mine';
import { Button } from '@/components/ui/button';

/** Одна мина на выбор: номер и готовые подписи — панель ничего не считает. */
export type DisarmMineOption = {
  number: number;
  accessibilityLabel: string;
  testID: string;
  isSelected: boolean;
};

/**
 * Что показывает панель (правила 1.18): выбор мины, причина, по которой
 * выбирать нечего (мин нет, мина последняя), или уже снятая мина.
 * Взаимоисключающие виды — поэтому union, а не пачка флагов.
 */
export type DisarmPanelContent =
  | {
      kind: 'pick';
      mines: readonly DisarmMineOption[];
      /** Очков не хватает: мины видны, но не выбираются (EXPL-06). */
      areMinesDisabled: boolean;
      /** Причина или действие — «Сначала выбери мину», «Снять мину №2 за 1 очко». */
      buttonLabel: string;
      isButtonDisabled: boolean;
      onSelectMine: (index: number) => void;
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
      <>
        <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
          {content.mines.map((mine, index) => (
            <DisarmMine
              accessibilityLabel={mine.accessibilityLabel}
              isDisabled={content.areMinesDisabled}
              isSelected={mine.isSelected}
              key={mine.testID}
              number={mine.number}
              testID={mine.testID}
              onPress={() => content.onSelectMine(index)}
            />
          ))}
        </View>

        <Button
          isDisabled={content.isButtonDisabled}
          label={content.buttonLabel}
          testID="explainer.btn-disarm"
          variant="secondary"
          onPress={content.onDisarm}
        />
      </>
    )}
  </View>
);
