import type { FC, ReactNode } from 'react';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { PrankIcon } from '@/components/game/prank-icon';
import { RoundStepButton } from '@/components/ui/round-step-button';
import type { PrankId, PrankTier } from '@/game';

type PrankCardProps = {
  id: PrankId;
  tier: PrankTier;
  name: string;
  /** Описание с оборота — «понятно без чтения правил» (§9 «Вид карты»). */
  description: string;
  /** «2 очка» — цена уже собрана локалью с числительным. */
  priceLabel: string;
  /** Подсказка на лице карты: «нажми, чтобы перевернуть». */
  flipHint: string;
  /** Подпись на лице, когда карта в корзине: «в корзине». */
  inCartLabel: string;
  isOpen: boolean;
  isInCart: boolean;
  /** «+» доступен: пакостей в корзине нет и остатка хватает (правила 1.20). */
  canAdd: boolean;
  /**
   * Почему «+» не нажимается — круглой кнопке подпись не уместить, поэтому
   * причина стоит строкой рядом (CLAUDE.md: неактивная кнопка объясняет себя).
   * null — объяснять нечего.
   */
  reason: string | null;
  addLabel: string;
  removeLabel: string;
  testID: string;
  onFlip: () => void;
  onAdd: () => void;
  onRemove: () => void;
};

/** §9: подложка цены темнеет с категорией — 1 успокаивает, 3 предупреждает. */
const priceSurfaceByTier: Record<PrankTier, string> = {
  1: 'bg-leaf-bg',
  2: 'bg-peach',
  3: 'bg-blast',
};
const priceLabelByTier: Record<PrankTier, string> = {
  1: 'text-ink',
  2: 'text-ink',
  3: 'text-tomato-deep',
};

const ICON_SIZE = 40;
const HALF_TURN_DEG = 180;
const EDGE_ON_DEG = 90;
const FLIP_MS = 420;
const FLIP_EASING = Easing.inOut(Easing.cubic);
/** Без перспективы `rotateY` не вращает, а сплющивает — как у кнопки-монеты. */
const PERSPECTIVE = 900;

type PriceTagProps = { priceLabel: string; tier: PrankTier };

const PriceTag: FC<PriceTagProps> = ({ priceLabel, tier }) => (
  <View className={`rounded-full border-1.5 border-ink px-3 py-1 ${priceSurfaceByTier[tier]}`}>
    <Text className={`font-body-extrabold text-body-sm ${priceLabelByTier[tier]}`}>
      {priceLabel}
    </Text>
  </View>
);

type FaceProps = { isInCart: boolean; children: ReactNode };

/**
 * Сторона карты: наклейка с тенью. В корзине — кремовая, как любая выбранная
 * карточка (DESIGN.md); меняется только цвет фона, а не класс-трансформация.
 */
const Face: FC<FaceProps> = ({ isInCart, children }) => (
  <View className="h-full">
    <View className="pointer-events-none absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-card bg-ink" />
    <View
      className={`h-full justify-center rounded-card border-2 border-ink px-4 ${
        isInCart ? 'bg-cream' : 'bg-card'
      }`}
    >
      {children}
    </View>
  </View>
);

/**
 * Карта пакости (§9 «Вид карты», правила 1.20). Лицо — значок, название, цена;
 * касание переворачивает карту вдоль вертикальной оси, и оборот того же
 * размера показывает описание и кнопки «−»/«+» корзины.
 *
 * Обе стороны лежат друг на друге и поворачиваются вместе с общим углом.
 * Видимость переключается **двоично** ровно на ребре (90°): плавная смена
 * прозрачности двух рисунков одного и того же даёт мигание в кадре, где
 * обе стороны полупрозрачны (CLAUDE.md, анимационные ловушки). Касания
 * получает только видимая сторона — невидимая лежит сверху и иначе перехватила
 * бы нажатие.
 */
export const PrankCard: FC<PrankCardProps> = ({
  id,
  tier,
  name,
  description,
  priceLabel,
  flipHint,
  inCartLabel,
  isOpen,
  isInCart,
  canAdd,
  reason,
  addLabel,
  removeLabel,
  testID,
  onFlip,
  onAdd,
  onRemove,
}) => {
  const turn = useSharedValue(isOpen ? HALF_TURN_DEG : 0);

  useEffect(() => {
    turn.set(withTiming(isOpen ? HALF_TURN_DEG : 0, { duration: FLIP_MS, easing: FLIP_EASING }));
  }, [isOpen, turn]);

  const frontStyle = useAnimatedStyle(() => ({
    opacity: turn.get() < EDGE_ON_DEG ? 1 : 0,
    transform: [{ perspective: PERSPECTIVE }, { rotateY: `${turn.get()}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: turn.get() < EDGE_ON_DEG ? 0 : 1,
    transform: [{ perspective: PERSPECTIVE }, { rotateY: `${turn.get() - HALF_TURN_DEG}deg` }],
  }));

  return (
    <View className="h-28" testID={testID}>
      <Animated.View
        className="absolute inset-0"
        pointerEvents={isOpen ? 'none' : 'auto'}
        style={frontStyle}
      >
        <Pressable accessibilityRole="button" className="h-full" onPress={onFlip}>
          <Face isInCart={isInCart}>
            <View className="flex-row items-center gap-3.5">
              {/* Значок — на квадратной плашке: он же будет меткой карты,
                  когда пакостей станет больше и названия начнут путаться. */}
              <View className="h-14 w-14 items-center justify-center rounded-btn-sm border-2 border-ink bg-peach">
                <PrankIcon id={id} size={ICON_SIZE} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="font-body-extrabold text-base text-ink" numberOfLines={2}>
                  {name}
                </Text>
                <Text
                  className={`font-body text-body-sm ${isInCart ? 'text-leaf-deep' : 'text-cocoa'}`}
                >
                  {isInCart ? inCartLabel : flipHint}
                </Text>
              </View>
              <PriceTag priceLabel={priceLabel} tier={tier} />
            </View>
          </Face>
        </Pressable>
      </Animated.View>

      <Animated.View
        className="absolute inset-0"
        pointerEvents={isOpen ? 'auto' : 'none'}
        style={backStyle}
      >
        {/* Касание мимо кнопок возвращает лицо; кнопки внутри выигрывают у
            внешнего нажатия и карту не переворачивают. */}
        <Pressable accessibilityRole="button" className="h-full" onPress={onFlip}>
          <Face isInCart={isInCart}>
            <View className="flex-row items-center gap-3">
              <View className="flex-1 gap-1">
                <Text className="font-body text-body-sm text-ink" numberOfLines={3}>
                  {description}
                </Text>
                {/* Строка причины занята всегда: появляясь, она сдвигала бы
                    описание (DESIGN.md: место резервируется заранее). */}
                <Text
                  className="font-body-extrabold text-body-sm text-cocoa"
                  numberOfLines={1}
                  testID={`${testID}-reason`}
                >
                  {reason ?? ' '}
                </Text>
              </View>
              <View className="flex-row gap-2">
                <RoundStepButton
                  accessibilityLabel={removeLabel}
                  isDisabled={!isInCart}
                  sign="minus"
                  testID={`${testID}-minus`}
                  onPress={onRemove}
                />
                <RoundStepButton
                  accessibilityLabel={addLabel}
                  isDisabled={!canAdd}
                  sign="plus"
                  testID={`${testID}-plus`}
                  onPress={onAdd}
                />
              </View>
            </View>
          </Face>
        </Pressable>
      </Animated.View>
    </View>
  );
};
