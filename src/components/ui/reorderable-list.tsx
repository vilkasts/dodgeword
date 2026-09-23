import { type FC, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

type ReorderableListProps<T> = {
  items: readonly T[];
  /** Постоянный ключ строки: по индексу нельзя — индекс и меняется при перестановке. */
  keyOf: (item: T) => string | number;
  /** Перестановка: строка с позиции `from` встаёт на позицию `to`. */
  onMove: (from: number, to: number) => void;
  renderItem: (item: T, index: number) => ReactNode;
  /**
   * false — перетаскивание выключено: пока строка в режиме ввода, касание по
   * полю (курсор, выделение) не должно превращаться в долгое нажатие.
   */
  isDragEnabled?: boolean;
  /** Зазор между строками: класс для раскладки и то же число для шага перетаскивания. */
  gap: ReorderableGap;
  testID: string;
};

type ReorderableGap = 'tight' | 'loose';

/** Класс и число — одна пара: шаг перетаскивания считается по тому же зазору, что и раскладка. */
const GAPS: Record<ReorderableGap, { className: string; px: number }> = {
  tight: { className: 'gap-2', px: 8 },
  loose: { className: 'gap-3', px: 12 },
};
/** Долгое нажатие разводит два вертикальных жеста: короткое ведение — прокрутка. */
const LONG_PRESS_MS = 200;
const LIFT_SCALE = 1.03;
const LIFT_ELEVATION = 8;
const SHIFT_MS = 160;
const NO_ACTIVE = -1;

const clamp = (value: number, min: number, max: number): number => {
  'worklet';

  return Math.min(Math.max(value, min), max);
};

/**
 * Состояние перетаскивания меняется функциями уровня модуля: компоненту
 * нельзя писать в shared value, пришедший пропсом, а переносить жест на
 * JS-поток нельзя тем более — это переход между потоками на каждом кадре.
 */
const beginDrag = (activeIndex: SharedValue<number>, index: number): void => {
  'worklet';

  activeIndex.value = index;
};

const moveDrag = (dragY: SharedValue<number>, translationY: number): void => {
  'worklet';

  dragY.value = translationY;
};

/** Карточку донесли до места: она там и остаётся, пока не придёт новый порядок. */
const holdDrop = (
  dragY: SharedValue<number>,
  isDropPending: SharedValue<boolean>,
  offset: number,
): void => {
  'worklet';

  isDropPending.value = true;
  dragY.value = offset;
};

/**
 * Отмена без перестановки: карточка едет обратно на своё место.
 *
 * Признак активной строки снимается **в конце** анимации, а не сразу: `dragY`
 * один на весь список, и стоит объявить список спокойным раньше времени — за
 * уезжающим смещением потянутся все карточки разом.
 */
const cancelDrag = (activeIndex: SharedValue<number>, dragY: SharedValue<number>): void => {
  'worklet';

  dragY.value = withTiming(0, { duration: SHIFT_MS }, (isFinished) => {
    'worklet';

    if (isFinished === true) activeIndex.value = NO_ACTIVE;
  });
};

/**
 * Сброс после перестановки — мгновенный и без анимации: список уже
 * перерисован в новом порядке, и карточка стоит ровно там, где палец её
 * оставил. Любое доигрывание здесь читалось бы как вторая подмена.
 */
const resetDrag = (
  activeIndex: SharedValue<number>,
  dragY: SharedValue<number>,
  isDropPending: SharedValue<boolean>,
): void => {
  activeIndex.value = NO_ACTIVE;
  dragY.value = 0;
  isDropPending.value = false;
};

type DraggableRowProps = {
  index: number;
  count: number;
  /** Высота карточки с зазором; 0 — ещё не измерена, тогда таскать нечего. */
  step: number;
  activeIndex: SharedValue<number>;
  dragY: SharedValue<number>;
  /** Перестановка ушла в store и ждёт нового порядка — сбрасывать нельзя. */
  isDropPending: SharedValue<boolean>;
  onDrop: (from: number, to: number) => void;
  onMeasure: (height: number) => void;
  isDragEnabled: boolean;
  children: ReactNode;
};

const DraggableRow: FC<DraggableRowProps> = ({
  index,
  count,
  step,
  activeIndex,
  dragY,
  isDropPending,
  onDrop,
  onMeasure,
  isDragEnabled,
  children,
}) => {
  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(step > 0 && isDragEnabled)
        .activateAfterLongPress(LONG_PRESS_MS)
        .onStart(() => {
          beginDrag(activeIndex, index);
        })
        .onUpdate((event) => {
          moveDrag(dragY, event.translationY);
        })
        .onEnd(() => {
          const target = clamp(index + Math.round(dragY.value / step), 0, count - 1);

          if (target === index) return;

          // Дотягиваем ровно до слота и замираем: сброс сделает список, когда
          // придёт новый порядок, — тогда смещение ноль и новое место совпадут.
          holdDrop(dragY, isDropPending, (target - index) * step);
          runOnJS(onDrop)(index, target);
        })
        .onFinalize(() => {
          // Отмена жеста или возврат на своё место: едем обратно.
          if (!isDropPending.value) cancelDrag(activeIndex, dragY);
        }),
    [activeIndex, count, dragY, index, isDragEnabled, isDropPending, onDrop, step],
  );

  const rowStyle = useAnimatedStyle(() => {
    const active = activeIndex.value;

    if (active === index) {
      return {
        transform: [{ translateY: dragY.value }, { scale: LIFT_SCALE }],
        zIndex: LIFT_ELEVATION,
        elevation: LIFT_ELEVATION,
      };
    }

    // Покой: ни смещений, ни анимации — после перестановки карточки уже
    // стоят на новых местах, и любое доигрывание читалось бы как вторая подмена.
    if (active === NO_ACTIVE || step === 0) {
      return { transform: [{ translateY: 0 }, { scale: 1 }], zIndex: 0 };
    }

    // Соседи расступаются: те, через кого карточка уже прошла, сдвигаются
    // на её место — так видно, куда она встанет, ещё до отпускания.
    const target = clamp(active + Math.round(dragY.value / step), 0, count - 1);
    const isPassedDown = active < index && index <= target;
    const isPassedUp = active > index && index >= target;
    const shift = isPassedDown ? -step : isPassedUp ? step : 0;

    return {
      transform: [{ translateY: withTiming(shift, { duration: SHIFT_MS }) }, { scale: 1 }],
      zIndex: 0,
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={rowStyle}
        onLayout={(event) => onMeasure(event.nativeEvent.layout.height)}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
};

/**
 * Список с перестановкой пальцем — игроки на подготовке (SETUP-12) и мины на
 * экране мин (MINE-10, правила 1.22).
 *
 * Строки лежат в обычном потоке, а не в виртуальном списке: их не больше
 * девяти, и своя раскладка позволяет не отдавать прокрутку экрана библиотеке.
 * Перетаскивание включается долгим нажатием — короткое ведение остаётся
 * прокруткой, иначе два вертикальных жеста дрались бы за палец. Короткое
 * касание проходит к строке как обычно.
 *
 * Поле ввода под жестом держать нельзя: оно само обрабатывает касание, жест не
 * видит отпускания пальца, через 200 мс включается перетаскивание и отнимает
 * у поля фокус — клавиатура прячется после первого символа. Поэтому строка в
 * покое показывает текст, а поле появляется только на время ввода (как имя
 * игрока в `player-card.tsx`), и на это время перетаскивание выключено.
 */
export const ReorderableList = <T,>({
  items,
  keyOf,
  onMove,
  renderItem,
  gap,
  isDragEnabled = true,
  testID,
}: ReorderableListProps<T>): ReactNode => {
  // Строки одинаковой высоты, поэтому меряется любая: шаг у всех один.
  const [rowHeight, setRowHeight] = useState(0);
  const activeIndex = useSharedValue(NO_ACTIVE);
  const dragY = useSharedValue(0);
  const isDropPending = useSharedValue(false);

  // Новый порядок пришёл — гасим перетаскивание одним кадром.
  useEffect(() => {
    resetDrag(activeIndex, dragY, isDropPending);
  }, [activeIndex, dragY, isDropPending, items]);

  const onMeasure = useCallback(
    (height: number) => setRowHeight((current) => (current === height ? current : height)),
    [],
  );

  return (
    <View className={GAPS[gap].className} testID={testID}>
      {items.map((item, index) => (
        <DraggableRow
          activeIndex={activeIndex}
          count={items.length}
          dragY={dragY}
          index={index}
          isDropPending={isDropPending}
          key={keyOf(item)}
          step={rowHeight + GAPS[gap].px}
          isDragEnabled={isDragEnabled}
          onDrop={onMove}
          onMeasure={onMeasure}
        >
          {renderItem(item, index)}
        </DraggableRow>
      ))}
    </View>
  );
};
