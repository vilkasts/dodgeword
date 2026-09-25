import type { FC } from 'react';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { DODGE_CAT_FACES } from '@/components/main/dodge-cat-shapes';
import { catFaces, catOpacity, catPoint } from '@/components/main/dodge-motion';
import { CatDrawing, MascotCat } from '@/components/ui/mascot-cat';
import { CAT_VIEW_BOX } from '@/components/ui/mascot-cat-shapes';

type DodgeCatProps = {
  /** Доля такта 0…1 — одна на всю сцену. */
  progress: SharedValue<number>;
};

/** Кот 2.0 в превью — 100 по ширине холста 80. */
const CAT_WIDTH = 100;
const CAT_HEIGHT = (CAT_WIDTH * CAT_VIEW_BOX.height) / CAT_VIEW_BOX.width;

/**
 * Кот заставки: четыре морды друг на друге — идёт (`calm` кота 2.0), рот «о»
 * и взгляды влево-вправо. Не смена настроения по состоянию: морды обязаны
 * попадать в кадр, а состояние в React пришло бы позже и мимо UI-потока.
 */
export const DodgeCat: FC<DodgeCatProps> = ({ progress }) => {
  const catStyle = useAnimatedStyle(() => {
    const point = catPoint(progress.get());

    return {
      opacity: catOpacity(progress.get()),
      transform: [
        { translateX: point.x - CAT_WIDTH / 2 },
        { translateY: point.y - CAT_HEIGHT / 2 },
      ],
    };
  });
  const walkStyle = useAnimatedStyle(() => ({ opacity: catFaces(progress.get()).walk }));
  const startledStyle = useAnimatedStyle(() => ({ opacity: catFaces(progress.get()).startled }));
  const lookLeftStyle = useAnimatedStyle(() => ({ opacity: catFaces(progress.get()).lookLeft }));
  const lookRightStyle = useAnimatedStyle(() => ({ opacity: catFaces(progress.get()).lookRight }));

  return (
    <Animated.View className="absolute left-0 top-0" style={catStyle}>
      <Animated.View style={walkStyle}>
        <MascotCat emotion="calm" size={CAT_WIDTH} />
      </Animated.View>
      <Animated.View className="absolute left-0 top-0" style={startledStyle}>
        <CatDrawing drawingKey="startled" shapes={DODGE_CAT_FACES.startled} size={CAT_WIDTH} />
      </Animated.View>
      <Animated.View className="absolute left-0 top-0" style={lookLeftStyle}>
        <CatDrawing drawingKey="lookLeft" shapes={DODGE_CAT_FACES.lookLeft} size={CAT_WIDTH} />
      </Animated.View>
      <Animated.View className="absolute left-0 top-0" style={lookRightStyle}>
        <CatDrawing drawingKey="lookRight" shapes={DODGE_CAT_FACES.lookRight} size={CAT_WIDTH} />
      </Animated.View>
    </Animated.View>
  );
};
