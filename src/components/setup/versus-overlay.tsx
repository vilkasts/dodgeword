import { type FC, useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AnimalIcon } from '@/components/ui/animal-icon';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { SwordIcon } from '@/components/ui/sword-icon';
import { useHaptics } from '@/hooks/use-haptics';

type VersusOverlayProps = {
  firstName: string;
  secondName: string;
  /** Зверь по существительному названия: рисунок стоит рядом со своей наклейкой. */
  firstAnimalId: string;
  secondAnimalId: string;
  /** Шапка повторяет экран названий: ярлык шага, крупная строка, шутка под ней. */
  stepLabel: string;
  title: string;
  hint: string;
  actionLabel: string;
  backLabel: string;
  onNext: () => void;
  /** Слой непрозрачный: без своей стрелки уйти с него можно было бы только на Android. */
  onBack: () => void;
  testID: string;
};

const SLIDE_IN_MS = 420;
const CLASH_DELAY_MS = 420;
const SHAKE_STEP_MS = 50;
const SHAKE_OFFSET = 4;
const SLIDE_DISTANCE = 170;
const SWORD_ANGLE = 38;
const SWORD_SIZE = 150;
/* Поле, в котором мечи скрещиваются: чуть больше самого меча под наклоном. */
const CLASH_SIZE = { height: 190, width: 190 };
/** Тот же размер, что и в свободной зоне экрана названий: зверь не мелкий. */
const ANIMAL_SIZE = 108;
/*
 * Искры бьют от места удара, поэтому по вертикали они вдвое ближе к клинкам,
 * чем углы поля: у края поля они читались как рамка, а не как удар.
 */
const SPARKS = [
  '-left-2 top-3.5',
  '-right-2 top-3.5',
  'bottom-3.5 -left-2',
  'bottom-3.5 -right-2',
] as const;

type NamePlateProps = {
  name: string;
  animalId: string;
  /** У нижней наклейки зверь стоит над названием — ближе к мечам. */
  isAnimalOnTop: boolean;
  /** Наклейки кренятся в разные стороны: команды смотрят друг на друга. */
  tilt: string;
  animalTestID: string;
  testID: string;
};

const NamePlate: FC<NamePlateProps> = ({
  name,
  animalId,
  isAnimalOnTop,
  tilt,
  animalTestID,
  testID,
}) => {
  const label = (
    <Text className="font-display text-display-sm text-ink" testID={testID}>
      {name}
    </Text>
  );
  const animal = <AnimalIcon animalId={animalId} size={ANIMAL_SIZE} testID={animalTestID} />;

  return (
    <View className={`relative ${tilt}`}>
      <View className="absolute inset-0 translate-x-1 translate-y-1 rounded-btn bg-ink" />
      <View className="items-center gap-1 rounded-btn border-2 border-ink bg-honey px-6 py-3">
        {isAnimalOnTop ? animal : label}
        {isAnimalOnTop ? label : animal}
      </View>
    </View>
  );
};

/**
 * «Соперники готовы» — обе команды выбрали названия (SETUP-11).
 *
 * Мечи съезжаются и скрещиваются: удар рифмуется со штампом на предыдущем
 * шаге. Слой, а не маршрут, — иначе «назад» с экрана игроков вёл бы сюда.
 */
export const VersusOverlay: FC<VersusOverlayProps> = ({
  firstName,
  secondName,
  firstAnimalId,
  secondAnimalId,
  stepLabel,
  title,
  hint,
  actionLabel,
  backLabel,
  onNext,
  onBack,
  testID,
}) => {
  const { clash } = useHaptics();
  const slide = useSharedValue(SLIDE_DISTANCE);
  const shake = useSharedValue(0);
  const sparkOpacity = useSharedValue(0);

  useEffect(() => {
    slide.value = withTiming(0, { duration: SLIDE_IN_MS, easing: Easing.out(Easing.cubic) });
    shake.value = withDelay(
      CLASH_DELAY_MS,
      withSequence(
        withTiming(-SHAKE_OFFSET, { duration: SHAKE_STEP_MS }),
        withTiming(SHAKE_OFFSET, { duration: SHAKE_STEP_MS }),
        withTiming(0, { duration: SHAKE_STEP_MS }),
      ),
    );
    sparkOpacity.value = withDelay(
      CLASH_DELAY_MS,
      withSequence(
        withTiming(1, { duration: SHAKE_STEP_MS }),
        withTiming(0, { duration: SHAKE_STEP_MS * 4 }),
      ),
    );

    // Хаптика идёт по тому же расписанию, что и тряска: на JS-потоке по
    // таймеру, а не из worklet'а — удар происходит в известный момент.
    const timer = setTimeout(clash, CLASH_DELAY_MS);

    return () => clearTimeout(timer);
  }, [clash, shake, slide, sparkOpacity]);

  // Порядок важен: сначала поворот, потом сдвиг — тогда меч едет вдоль
  // собственного клинка, как выпад, а не по экрану вбок.
  const leftSwordStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `-${SWORD_ANGLE}deg` }, { translateY: slide.value }],
  }));
  const rightSwordStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${SWORD_ANGLE}deg` }, { translateY: slide.value }],
  }));
  const clashStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const sparkStyle = useAnimatedStyle(() => ({ opacity: sparkOpacity.value }));

  return (
    <View className="absolute inset-0 gap-4 bg-butter p-6" testID={testID}>
      {/* Та же шапка, что и на самом экране: слой лежит от края, поэтому
          собственный отступ 6 ставит стрелку и строки на прежние места. */}
      <View className="flex-row items-start gap-3">
        <BackButton accessibilityLabel={backLabel} testID={`${testID}-back`} onPress={onBack} />

        <View className="flex-1 gap-1">
          <Text className="font-body-extrabold text-label text-cocoa">{stepLabel}</Text>
          <Text className="font-display text-display-md text-ink" testID={`${testID}-title`}>
            {title}
          </Text>
          <Text className="font-body text-base text-cocoa">{hint}</Text>
        </View>
      </View>

      {/* Свободное место делится между блоками, а не задаётся отступами:
          композиция сама ужимается на невысоком экране. */}
      <View className="flex-1 items-center justify-between py-2">
        <NamePlate
          animalId={firstAnimalId}
          animalTestID={`${testID}-animal-first`}
          isAnimalOnTop={false}
          name={firstName}
          testID={`${testID}-first`}
          tilt="-rotate-1"
        />

        {/* Мечи лежат друг на друге и повёрнуты в разные стороны: центр вида
            приходится на середину клинка, поэтому скрещиваются они лезвиями. */}
        <Animated.View
          className="relative items-center justify-center"
          style={[clashStyle, CLASH_SIZE]}
        >
          {SPARKS.map((position) => (
            <Animated.View
              className={`absolute h-0.75 w-7 rounded-full bg-ink ${position}`}
              key={position}
              style={sparkStyle}
            />
          ))}
          <Animated.View className="absolute" style={leftSwordStyle}>
            <SwordIcon size={SWORD_SIZE} />
          </Animated.View>
          <Animated.View className="absolute" style={rightSwordStyle}>
            <SwordIcon size={SWORD_SIZE} />
          </Animated.View>
        </Animated.View>

        <NamePlate
          animalId={secondAnimalId}
          animalTestID={`${testID}-animal-second`}
          isAnimalOnTop
          name={secondName}
          testID={`${testID}-second`}
          tilt="rotate-1"
        />
      </View>

      <Button label={actionLabel} testID={`${testID}-next`} onPress={onNext} />
    </View>
  );
};
