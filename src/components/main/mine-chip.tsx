import type { FC } from 'react';
import { View } from 'react-native';

import { MinePlate } from '@/components/ui/mine-plate';

type MineChipProps = {
  label: string;
  /** Класс наклона: плашки на сцене стоят вразнобой. Постоянный на всю жизнь
   * элемента — менять класс трансформации у смонтированного нельзя. */
  tilt: string;
  left: number;
  top: number;
};

/**
 * Слово-ловушка в демке главного экрана: та же мина, что у судьи, только
 * поставленная в точку сцены и накренённая. Рисунок и рожки живут в
 * `ui/mine-plate.tsx` — мина в игре одна.
 */
export const MineChip: FC<MineChipProps> = ({ label, tilt, left, top }) => (
  <View className={`absolute ${tilt}`} style={{ left, top }}>
    <MinePlate label={label} />
  </View>
);
