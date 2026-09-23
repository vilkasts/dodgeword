import type { FC } from 'react';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from '@/components/ui/svg-colors';

type DragHandleIconProps = {
  size?: number;
};

const VIEW_BOX = 24;
const DEFAULT_SIZE = 16;
const STROKE = 2.5;
const LINES = ['M5 7 H19', 'M5 12 H19', 'M5 17 H19'];

/**
 * «≡» — знак того, что строку можно передвинуть (правила 1.22). Это подсказка,
 * а не ручка: тянут за саму строку долгим нажатием. Цвет второстепенный
 * (`cocoa`), чтобы значок не спорил с номером мины рядом.
 */
export const DragHandleIcon: FC<DragHandleIconProps> = ({ size = DEFAULT_SIZE }) => (
  <Svg
    fill="none"
    height={size}
    stroke={SVG_COLORS.cocoa}
    strokeLinecap="round"
    strokeWidth={STROKE}
    viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`}
    width={size}
  >
    {LINES.map((d) => (
      <Path d={d} key={d} />
    ))}
  </Svg>
);
