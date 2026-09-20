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
 * Шесть линий по бокам — рассечённый воздух: мечи идут навстречу друг другу
 * быстро, и штрихи держатся ровно столько, сколько длится их разгон. На ударе
 * они гаснут — дальше лететь уже нечему.
 *
 * Средние стоят по половине высоты поля, а не строго по центру: штрих высотой
 * 3 съезжает вниз на полтора пикселя, и на фоне клинка это незаметно, зато
 * обходится без отдельного токена ради полуторапиксельной поправки.
 */
const AIR_LINES = [
  '-left-2 top-17.5',
  '-right-2 top-17.5',
  'left-3 top-1/2',
  'right-3 top-1/2',
  'bottom-17.5 -left-2',
  'bottom-17.5 -right-2',
] as const;
/** Штрихи успевают погаснуть к самому удару, а не после него. */
const AIR_FADE_MS = 90;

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
  const airOpacity = useSharedValue(1);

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
    airOpacity.value = withDelay(
      CLASH_DELAY_MS - AIR_FADE_MS,
      withTiming(0, { duration: AIR_FADE_MS }),
    );

    // Хаптика идёт по тому же расписанию, что и тряска: на JS-потоке по
    // таймеру, а не из worklet'а — удар происходит в известный момент.
    const timer = setTimeout(clash, CLASH_DELAY_MS);

    return () => clearTimeout(timer);
  }, [airOpacity, clash, shake, slide]);

  // Порядок важен: сначала поворот, потом сдвиг — тогда меч едет вдоль
  // собственного клинка, как выпад, а не по экрану вбок.
  const leftSwordStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `-${SWORD_ANGLE}deg` }, { translateY: slide.value }],
  }));
  const rightSwordStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${SWORD_ANGLE}deg` }, { translateY: slide.value }],
  }));
  const clashStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const airStyle = useAnimatedStyle(() => ({ opacity: airOpacity.value }));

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

      {/* Тройка стоит плотной группой по центру, а не растянута по высоте:
          иначе просвет до мечей зависел бы от экрана. Своего просвета у группы
          нет — наклейки подтянуты вплотную и заходят на поле мечей (см. -my-5
          ниже). */}
      <View className="flex-1 items-center justify-center">
        <NamePlate
          animalId={firstAnimalId}
          animalTestID={`${testID}-animal-first`}
          isAnimalOnTop={false}
          name={firstName}
          testID={`${testID}-first`}
          tilt="-rotate-1"
        />

        {/* Мечи лежат друг на друге и повёрнуты в разные стороны: центр вида
            приходится на середину клинка, поэтому скрещиваются они лезвиями.

            Поле 190 заметно больше самих клинков, и пустота в нём лежит
            неравномерно: точка поворота — середина клинка, а не середина меча,
            поэтому после наклона в 38 градусов навершия уходят вниз, а острия
            не достают до верха. Чернила занимают 64…155, то есть сверху пусто
            64, снизу 35. Отсюда разные поля: сверху срезаем 36, снизу 8 —
            просветы до рисунка выравниваются на 28 и 27. Равные поля дали бы
            44 сверху и 15 снизу, и мечи липли бы к нижней наклейке. */}
        <Animated.View
          className="relative -mb-2 -mt-9 items-center justify-center"
          style={[clashStyle, CLASH_SIZE]}
        >
          {AIR_LINES.map((position) => (
            <Animated.View
              className={`absolute h-0.75 w-7 rounded-full bg-ink ${position}`}
              key={position}
              style={airStyle}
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
