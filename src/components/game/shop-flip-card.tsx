import type { FC, ReactNode } from 'react';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { RoundStepButton } from '@/components/ui/round-step-button';
import type { PrankTier } from '@/game';

/** Строка на лице карты под названием: подсказка, «в корзине», причина отказа. */
export type ShopCardNote = {
  text: string;
  /** hint — «нажми, чтобы перевернуть»; success — в корзине; danger — не хватает очков. */
  tone: 'hint' | 'success' | 'danger' | 'muted';
};

type ShopFlipCardProps = {
  /** Значок на квадратной плашке слева — уже в нужном цвете. */
  icon: ReactNode;
  name: string;
  /** «2 очка» — цена уже собрана локалью с числительным. */
  priceLabel: string;
  /** Цвет цены по категории (§9): 1 успокаивает, 3 предупреждает. */
  priceTier: PrankTier;
  /** Описание с оборота — «понятно без чтения правил» (§9 «Вид карты»). */
  description: string;
  /** Вторая строка оборота — «Мин в корзине: 1 из 2»; null — её нет. */
  status: string | null;
  note: ShopCardNote;
  /** Фон карты: пакости на белом, «Ещё мина» — на подложке опасности. */
  surface: 'card' | 'blast';
  isOpen: boolean;
  isInCart: boolean;
  /**
   * Карта недоступна целиком (правила 1.20): другая пакость уже в корзине или
   * не хватает очков. Серая, но переворачивается — прочитать описание можно.
   */
  isDisabled: boolean;
  canAdd: boolean;
  canRemove: boolean;
  addLabel: string;
  removeLabel: string;
  testID: string;
  onFlip: () => void;
  onAdd: () => void;
  onRemove: () => void;
};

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
// Полные имена классов: собранный из кусков `bg-${surface}` Tailwind не найдёт.
const surfaceClass: Record<ShopFlipCardProps['surface'], string> = {
  card: 'bg-card',
  blast: 'bg-blast',
};
const noteColorByTone: Record<ShopCardNote['tone'], string> = {
  hint: 'text-cocoa',
  success: 'text-leaf-deep',
  danger: 'text-tomato-deep',
  muted: 'text-sand',
};

const HALF_TURN_DEG = 180;
const EDGE_ON_DEG = 90;
const FLIP_MS = 420;
const FLIP_EASING = Easing.inOut(Easing.cubic);
/** Без перспективы `rotateX` не вращает, а сплющивает — как у кнопки-монеты. */
const PERSPECTIVE = 900;

type PriceTagProps = { label: string; tier: PrankTier; isMuted: boolean };

const PriceTag: FC<PriceTagProps> = ({ label, tier, isMuted }) => (
  <View
    className={`rounded-full border-1.5 px-2.5 py-0.5 ${
      isMuted ? 'border-sand bg-butter' : `border-ink ${priceSurfaceByTier[tier]}`
    }`}
  >
    <Text
      className={`font-body-extrabold text-body-sm ${isMuted ? 'text-sand' : priceLabelByTier[tier]}`}
    >
      {label}
    </Text>
  </View>
);

type ControlsProps = {
  priceLabel: string;
  priceTier: PrankTier;
  isDisabled: boolean;
  canAdd: boolean;
  canRemove: boolean;
  addLabel: string;
  removeLabel: string;
  /** testID только у видимой стороны: две одинаковые метки на экране путали бы e2e. */
  testID: string | undefined;
  onAdd: () => void;
  onRemove: () => void;
};

/**
 * Правая колонка карты — одна и та же на лице и на обороте: цена, прижатая
 * вправо, и под ней «−»/«+». При перевороте меняется только левая часть, а
 * цена и кнопки встают ровно туда же, где стояли, — глазу не за чем прыгать.
 */
const Controls: FC<ControlsProps> = ({
  priceLabel,
  priceTier,
  isDisabled,
  canAdd,
  canRemove,
  addLabel,
  removeLabel,
  testID,
  onAdd,
  onRemove,
}) => (
  <View className="gap-1.5">
    <View className="self-end">
      <PriceTag isMuted={isDisabled} label={priceLabel} tier={priceTier} />
    </View>
    <View className="flex-row gap-2">
      <RoundStepButton
        accessibilityLabel={removeLabel}
        isDisabled={isDisabled || !canRemove}
        sign="minus"
        testID={testID === undefined ? undefined : `${testID}-minus`}
        onPress={onRemove}
      />
      <RoundStepButton
        accessibilityLabel={addLabel}
        isDisabled={isDisabled || !canAdd}
        sign="plus"
        testID={testID === undefined ? undefined : `${testID}-plus`}
        onPress={onAdd}
      />
    </View>
  </View>
);

type FaceProps = { surface: string; border: string; children: ReactNode };

const Face: FC<FaceProps> = ({ surface, border, children }) => (
  <View className="h-full">
    <View className="pointer-events-none absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-card bg-ink" />
    <View className={`h-full justify-center rounded-card border-2 px-3.5 ${border} ${surface}`}>
      {children}
    </View>
  </View>
);

/**
 * Карта магазина (§9 «Вид карты», правила 1.20) — одна на пакости и «Ещё мину».
 * Лицо — значок, название, строка-пояснение и цена; касание переворачивает
 * карту вдоль горизонтальной оси, и оборот того же размера показывает
 * описание, цену и круглые «−»/«+».
 *
 * Обе стороны лежат друг на друге и поворачиваются вместе. Видимость
 * переключается **двоично** на ребре (90°): плавная смена прозрачности двух
 * рисунков даёт мигание в кадре, где обе полупрозрачны (CLAUDE.md). Касания
 * получает только видимая сторона.
 *
 * Все переключения состояния — цветом: смена классов трансформаций у живого
 * узла роняет NativeWind (nativewind#1536), цветовых — нет.
 */
export const ShopFlipCard: FC<ShopFlipCardProps> = ({
  icon,
  name,
  priceLabel,
  priceTier,
  description,
  status,
  note,
  surface,
  isOpen,
  isInCart,
  isDisabled,
  canAdd,
  canRemove,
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
    transform: [{ perspective: PERSPECTIVE }, { rotateX: `${turn.get()}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: turn.get() < EDGE_ON_DEG ? 0 : 1,
    transform: [{ perspective: PERSPECTIVE }, { rotateX: `${turn.get() - HALF_TURN_DEG}deg` }],
  }));

  // Серая — недоступна; кремовая — выбрана (DESIGN.md); иначе свой фон карты.
  const faceSurface = isDisabled ? 'bg-butter' : isInCart ? 'bg-cream' : surfaceClass[surface];
  const faceBorder = isDisabled ? 'border-sand' : 'border-ink';
  const nameColor = isDisabled ? 'text-sand' : 'text-ink';
  const controls = {
    priceLabel,
    priceTier,
    isDisabled,
    canAdd,
    canRemove,
    addLabel,
    removeLabel,
    onAdd,
    onRemove,
  };

  return (
    <View className="h-24" testID={testID}>
      <Animated.View
        className="absolute inset-0"
        pointerEvents={isOpen ? 'none' : 'auto'}
        style={frontStyle}
      >
        <Pressable accessibilityRole="button" className="h-full" onPress={onFlip}>
          <Face border={faceBorder} surface={faceSurface}>
            <View className="flex-row items-center gap-3">
              <View
                className={`h-11 w-11 items-center justify-center rounded-xl border-2 ${
                  isDisabled ? 'border-sand bg-butter' : 'border-ink bg-peach'
                }`}
              >
                {icon}
              </View>
              <View className="flex-1 gap-0.5">
                <Text className={`font-body-extrabold text-base ${nameColor}`} numberOfLines={2}>
                  {name}
                </Text>
                <Text
                  className={`font-body text-body-sm ${noteColorByTone[note.tone]}`}
                  numberOfLines={2}
                  testID={`${testID}-note`}
                >
                  {note.text}
                </Text>
              </View>
              <Controls {...controls} testID={isOpen ? undefined : testID} />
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
          <Face border={faceBorder} surface={faceSurface}>
            <View className="flex-row items-center gap-3">
              <View className="flex-1 gap-0.5">
                <Text
                  className={`font-body text-body-md ${nameColor}`}
                  numberOfLines={status === null ? 3 : 2}
                >
                  {description}
                </Text>
                {status !== null && (
                  <Text
                    className={`font-body-extrabold text-body-sm ${
                      isDisabled ? 'text-sand' : 'text-cocoa'
                    }`}
                    numberOfLines={1}
                    testID={`${testID}-status`}
                  >
                    {status}
                  </Text>
                )}
              </View>
              <Controls {...controls} testID={isOpen ? testID : undefined} />
            </View>
          </Face>
        </Pressable>
      </Animated.View>
    </View>
  );
};
