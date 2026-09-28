import { useEffect, type FC } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { MinePlacement } from '@/components/game/mine-ring-layout';
import { MineIcon } from '@/components/ui/mine-icon';
import { SVG_COLORS } from '@/components/ui/svg-colors';

/**
 * Вид мины у объясняющего (правила 1.39): спит до раскрытия слова, взведена
 * после, выбрана для разминирования, снята. Слов на минах нет ни в одном виде.
 */
export type RingMineState = 'asleep' | 'armed' | 'selected' | 'disarmed';

type RingMineProps = {
  /** Номер — порядок вписанных полей без пустых (MINE-09). */
  number: number;
  state: RingMineState;
  placement: MinePlacement;
  /** Касание выбирает мину: только после раскрытия и когда снимать можно (EXPL-05/06). */
  isSelectable: boolean;
  accessibilityLabel: string;
  testID: string;
  onPress: () => void;
};

// Размер — по виду: выбранная крупнее, спящая и снятая мельче. Все ≥ 44 —
// мишень для пальца (DESIGN.md), и все одинаковые внутри вида — размер не
// выдаёт длину слова.
const SIZE: Record<RingMineState, number> = { asleep: 44, armed: 48, selected: 56, disarmed: 44 };
const FILL: Record<RingMineState, string> = {
  asleep: SVG_COLORS.butter,
  armed: SVG_COLORS.blast,
  selected: SVG_COLORS.honey,
  disarmed: SVG_COLORS.butter,
};
const STROKE: Record<RingMineState, string> = {
  asleep: SVG_COLORS.sand,
  armed: SVG_COLORS.ink,
  selected: SVG_COLORS.ink,
  disarmed: SVG_COLORS.sand,
};
// Только цвет, кегль и зачёркивание: их менять на живом узле можно, а классы
// трансформаций — нельзя (CLAUDE.md); поворот приходит стилем от сцены.
const NUMBER_CLASS: Record<RingMineState, string> = {
  asleep: 'font-display text-body-md text-sand',
  armed: 'font-display text-body-lg text-ink',
  selected: 'font-display text-body-xl text-ink',
  disarmed: 'font-display text-body-md text-sand line-through',
};

/** Взвод — короткий вздрог, волной по часовой стрелке: номер задаёт задержку. */
const ARM_SCALE = 1.18;
const ARM_UP_MS = 110;
const ARM_DOWN_MS = 170;
const ARM_STAGGER_MS = 35;

/**
 * Мина вокруг карточки слова (§6 экран 2, правила 1.39): круглая, с рожками,
 * с номером, в одном из четырёх видов. Стоит абсолютно — место и наклон
 * считает сцена (`mine-ring.tsx`) по измеренной карточке.
 */
export const RingMine: FC<RingMineProps> = ({
  number,
  state,
  placement,
  isSelectable,
  accessibilityLabel,
  testID,
  onPress,
}) => {
  const scale = useSharedValue(1);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const isAwake = state !== 'asleep';
  const size = SIZE[state];

  // Анимация — из эффекта, а не из рендера (React Compiler). Срабатывает, когда
  // мина просыпается: касание карточки взводит все мины разом.
  useEffect(() => {
    if (!isAwake) return;

    scale.set(
      withDelay(
        number * ARM_STAGGER_MS,
        withSequence(
          withTiming(ARM_SCALE, { duration: ARM_UP_MS }),
          withTiming(1, { duration: ARM_DOWN_MS }),
        ),
      ),
    );
  }, [isAwake, number, scale]);

  return (
    <View
      className={isSelectable ? 'absolute' : 'pointer-events-none absolute'}
      // Место и наклон — рантайм-значения: сцена считает их от ширины телефона
      // и высоты карточки (CLAUDE.md разрешает инлайн именно для них).
      style={{
        left: placement.centerX - size / 2,
        top: placement.centerY - size / 2,
        width: size,
        height: size,
        transform: [{ rotate: `${placement.rotateDeg}deg` }],
      }}
    >
      <Animated.View className="flex-1" style={pulseStyle}>
        <Pressable
          accessibilityLabel={accessibilityLabel}
          accessibilityRole="radio"
          accessibilityState={{ selected: state === 'selected', disabled: !isSelectable }}
          className="flex-1 items-center justify-center"
          disabled={!isSelectable}
          testID={testID}
          onPress={onPress}
        >
          <View className="absolute inset-0">
            <MineIcon fill={FILL[state]} size={size} stroke={STROKE[state]} />
          </View>
          <Text className={NUMBER_CLASS[state]}>{number}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
};
