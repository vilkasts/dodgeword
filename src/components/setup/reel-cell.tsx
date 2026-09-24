import type { FC, ReactNode } from 'react';
import Animated, {
  Extrapolation,
  type SharedValue,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';

type ReelCellProps = {
  /** Номер ячейки на ленте. */
  step: number;
  /** Позиция ленты в шагах: какой шаг сейчас в центре окошка. */
  position: SharedValue<number>;
  height: number;
  /** За сколько шагов вверх от центра ячейка гаснет целиком. */
  fadeAbove?: number;
  children: ReactNode;
};

/** Снизу ячейка проявляется за целый шаг. */
const FADE_BELOW = 1;
const FADE_OPACITY = [0, 1, 0];

/**
 * Ячейка ленты, которая растворяется, уходя от центра: край окошка
 * не отрезает её, а гасит. Плавно здесь можно — в отличие от смены картинки
 * на месте, соседние ячейки не лежат друг на друге.
 */
export const ReelCell: FC<ReelCellProps> = ({
  step,
  position,
  height,
  fadeAbove = FADE_BELOW,
  children,
}) => {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(
      step - position.get(),
      [-fadeAbove, 0, FADE_BELOW],
      FADE_OPACITY,
      Extrapolation.CLAMP,
    ),
  }));

  return (
    <Animated.View className="items-center justify-center" style={[{ height }, style]}>
      {children}
    </Animated.View>
  );
};
