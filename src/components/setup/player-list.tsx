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

import type { Player } from '@/game';

type PlayerListProps = {
  players: readonly Player[];
  /** Перестановка: игрок с позиции `from` встаёт на позицию `to`. */
  onMove: (from: number, to: number) => void;
  renderCard: (player: Player) => ReactNode;
  testID: string;
};

/** Зазор между карточками — тот же `gap-3`, но числом: по нему считается шаг. */
const GAP = 12;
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
  children,
}) => {
  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(step > 0)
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
    [activeIndex, count, dragY, index, isDropPending, onDrop, step],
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
 * Список игроков с перестановкой пальцем (SETUP-12).
 *
 * Карточки лежат в обычном потоке, а не в виртуальном списке: их не больше
 * пяти, и своя раскладка позволяет не отдавать прокрутку экрана библиотеке.
 * Перетаскивание включается долгим нажатием — короткое ведение остаётся
 * прокруткой, иначе два вертикальных жеста дрались бы за палец.
 */
export const PlayerList: FC<PlayerListProps> = ({ players, onMove, renderCard, testID }) => {
  // Карточки одинаковой высоты, поэтому меряется любая: шаг у всех один.
  const [rowHeight, setRowHeight] = useState(0);
  const activeIndex = useSharedValue(NO_ACTIVE);
  const dragY = useSharedValue(0);
  const isDropPending = useSharedValue(false);

  // Новый порядок пришёл — гасим перетаскивание одним кадром.
  useEffect(() => {
    resetDrag(activeIndex, dragY, isDropPending);
  }, [activeIndex, dragY, isDropPending, players]);

  const onMeasure = useCallback(
    (height: number) => setRowHeight((current) => (current === height ? current : height)),
    [],
  );

  return (
    <View className="gap-3" testID={testID}>
      {players.map((player, index) => (
        <DraggableRow
          activeIndex={activeIndex}
          count={players.length}
          dragY={dragY}
          index={index}
          isDropPending={isDropPending}
          key={player.number}
          step={rowHeight + GAP}
          onDrop={onMove}
          onMeasure={onMeasure}
        >
          {renderCard(player)}
        </DraggableRow>
      ))}
    </View>
  );
};
