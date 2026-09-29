import { useState, type FC, type ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';

import { placeMines } from '@/components/game/mine-ring-layout';
import { RingMine, type RingMineState } from '@/components/game/ring-mine';

export type RingMineOption = {
  state: RingMineState;
  isSelectable: boolean;
  accessibilityLabel: string;
  testID: string;
  onPress: () => void;
};

type MineRingProps = {
  /** Мины по порядку номеров: индекс + 1 — номер мины. */
  mines: readonly RingMineOption[];
  /** Карточка слова — она в центре, мины вокруг. */
  children: ReactNode;
  testID?: string;
};

// Отступы сцены — место под кольцо мин. Числа обязаны совпадать с классами
// `px-9 pt-9 pb-10` ниже: по ним, а не по `onLayout` карточки, считается её левый
// и верхний край (смещение из `onLayout` и абсолютный слой меряются от разных
// коробок — CLAUDE.md). Мины налезают на карточку (правила 1.40), поэтому наружу
// торчит немного: сбоку и сверху выбранная мина 56 с выносом до 8 — 36 px;
// снизу вынос не больше 12 — 40 px: pb-10 (40) вместе с зазором gap-3 (12) до кнопки
// разминирования (`explainer-screen.tsx`): от карточки до кнопки 52, и угловая мина
// (край в 36) не касается кнопки — зазор 16.
const CARD_INSET_X = 36;
const CARD_INSET_TOP = 36;

type Measured = { stageWidth: number; cardHeight: number };

/**
 * Карточка слова и мины вокруг неё (§6 экран 2, правила 1.39, 1.40).
 *
 * Мины кладутся только после замера: до него места неизвестны, а угаданные
 * координаты на узком телефоне поставили бы мину на штамп.
 */
export const MineRing: FC<MineRingProps> = ({ mines, children, testID }) => {
  const [measured, setMeasured] = useState<Measured>({ stageWidth: 0, cardHeight: 0 });
  const isMeasured = measured.stageWidth > 0 && measured.cardHeight > 0;

  // Замеры приходят двумя событиями подряд: обновление — от текущего значения,
  // а не от замыкания, иначе второе затёрло бы первое.
  const onStageLayout = (event: LayoutChangeEvent): void => {
    const { width } = event.nativeEvent.layout;

    setMeasured((current) =>
      current.stageWidth === width ? current : { ...current, stageWidth: width },
    );
  };

  const onCardLayout = (event: LayoutChangeEvent): void => {
    const { height } = event.nativeEvent.layout;

    setMeasured((current) =>
      current.cardHeight === height ? current : { ...current, cardHeight: height },
    );
  };

  const placements = isMeasured
    ? placeMines(mines.length, {
        left: CARD_INSET_X,
        top: CARD_INSET_TOP,
        width: measured.stageWidth - CARD_INSET_X * 2,
        height: measured.cardHeight,
      })
    : [];

  return (
    <View className="w-full px-9 pb-10 pt-9" testID={testID} onLayout={onStageLayout}>
      <View onLayout={onCardLayout}>{children}</View>

      {/* Мины — после карточки: так они лежат поверх её края, и касание мины
          не доходит до шторки под ней. */}
      {placements.map((placement, index) => {
        const mine = mines[index];

        if (mine === undefined) return null;

        return (
          <RingMine
            accessibilityLabel={mine.accessibilityLabel}
            isSelectable={mine.isSelectable}
            key={mine.testID}
            number={index + 1}
            placement={placement}
            state={mine.state}
            testID={mine.testID}
            onPress={mine.onPress}
          />
        );
      })}
    </View>
  );
};
