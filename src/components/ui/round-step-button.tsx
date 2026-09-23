import type { FC } from 'react';
import { Pressable } from 'react-native';
import { Path, Svg } from 'react-native-svg';

import { SVG_COLORS } from '@/components/ui/svg-colors';

type RoundStepButtonProps = {
  sign: 'plus' | 'minus';
  /** Для скринридера: что именно прибавится или убавится. */
  accessibilityLabel: string;
  isDisabled: boolean;
  /** Необязателен: у скрытой стороны карты магазина метки нет. */
  testID?: string;
  onPress: () => void;
};

const ICON_SIZE = 18;
const VIEW_BOX = 24;
const STROKE = 3;
const HORIZONTAL = 'M5 12 H19';
const VERTICAL = 'M12 5 V19';

/**
 * Круглая кнопка «−»/«+» 44×44 (правила 1.20: корзина магазина). Знак нарисован,
 * а не набран: у шрифта «+» и «−» разной ширины и сидят на разной высоте, и
 * две кнопки рядом смотрелись бы вразнобой.
 *
 * Неактивная красится цветом, а не подменой класса-трансформации: смена
 * цветовых классов у живого узла безопасна (nativewind#1536 — про трансформации).
 */
export const RoundStepButton: FC<RoundStepButtonProps> = ({
  sign,
  accessibilityLabel,
  isDisabled,
  testID,
  onPress,
}) => {
  const stroke = isDisabled ? SVG_COLORS.sand : SVG_COLORS.ink;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      className={`h-11 w-11 items-center justify-center rounded-full border-2 ${
        isDisabled ? 'border-sand bg-butter' : 'border-ink bg-card'
      }`}
      disabled={isDisabled}
      testID={testID}
      onPress={onPress}
    >
      <Svg
        fill="none"
        height={ICON_SIZE}
        stroke={stroke}
        strokeLinecap="round"
        strokeWidth={STROKE}
        viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`}
        width={ICON_SIZE}
      >
        <Path d={HORIZONTAL} />
        {sign === 'plus' && <Path d={VERTICAL} />}
      </Svg>
    </Pressable>
  );
};
