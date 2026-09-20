import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';

type CurseCardProps = {
  name: string;
  /** Описание с оборота — «понятно без чтения правил» (§9 «Вид карты»). */
  description: string;
  /** «2 очка» — цена уже собрана локалью с числительным. */
  priceLabel: string;
  /** Подсказка на лице карты: «нажми, чтобы перевернуть». */
  flipHint: string;
  isOpen: boolean;
  /** «Купить за 3» — показывается только на обороте (§9 «Вид карты»). */
  buyLabel: string;
  /** SHOP-09: не хватает очков или усложнение за ход уже куплено. */
  isBuyDisabled: boolean;
  testID: string;
  onPress: () => void;
  onBuy: () => void;
};

/** §9: подложка цены темнеет с категорией — 1 успокаивает, 3 предупреждает. */
const priceSurfaceByTier: Record<number, string> = {
  1: 'bg-leaf-bg',
  2: 'bg-peach',
  3: 'bg-blast',
};
const priceLabelByTier: Record<number, string> = {
  1: 'text-ink',
  2: 'text-ink',
  3: 'text-tomato-deep',
};

type PriceTagProps = { priceLabel: string; tier: number };

const PriceTag: FC<PriceTagProps> = ({ priceLabel, tier }) => (
  <View className={`rounded-full border-1.5 border-ink px-3 py-1 ${priceSurfaceByTier[tier]}`}>
    <Text className={`font-body-extrabold text-body-sm ${priceLabelByTier[tier]}`}>
      {priceLabel}
    </Text>
  </View>
);

type CurseCardFullProps = CurseCardProps & { tier: number };

/**
 * Карта усложнения (§9 «Вид карты»): лицо — название и цена, оборот —
 * описание. Касание переворачивает, повторное возвращает лицо (SHOP-03).
 *
 * Лицо и оборот — **разные элементы** с разными ключами, а не один с
 * меняющимся классом: NativeWind не переживает смену класса-трансформации у
 * смонтированного элемента (CLAUDE.md, nativewind#1536).
 */
export const CurseCard: FC<CurseCardFullProps> = ({
  name,
  description,
  priceLabel,
  flipHint,
  isOpen,
  buyLabel,
  isBuyDisabled,
  tier,
  testID,
  onPress,
  onBuy,
}) =>
  isOpen ? (
    <View className="relative -rotate-1" key="open">
      <View className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-card bg-ink" />
      <Pressable
        className="gap-2.5 rounded-card border-3 border-ink bg-cream px-4 py-3.75"
        testID={testID}
        onPress={onPress}
      >
        <View className="flex-row items-center justify-between gap-3">
          <Text className="flex-1 font-body-extrabold text-base text-ink">{name}</Text>
          <PriceTag priceLabel={priceLabel} tier={tier} />
        </View>
        <Text className="font-body text-sm text-ink">{description}</Text>
        {/* Кнопка внутри перевёрнутой карты: касание по ней не переворачивает
            карту обратно — вложенное нажатие выигрывает у внешнего. */}
        <Button
          isDisabled={isBuyDisabled}
          label={buyLabel}
          testID="shop.card-buy"
          onPress={onBuy}
        />
      </Pressable>
    </View>
  ) : (
    <View className="relative" key="closed">
      <View className="pointer-events-none absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-card bg-ink" />
      <Pressable
        className="flex-row items-center gap-3.5 rounded-card border-2 border-ink bg-card px-4 py-3.5"
        testID={testID}
        onPress={onPress}
      >
        <View className="flex-1 gap-0.5">
          <Text className="font-body-extrabold text-base text-ink">{name}</Text>
          <Text className="font-body text-body-sm text-cocoa">{flipHint}</Text>
        </View>
        <PriceTag priceLabel={priceLabel} tier={tier} />
      </Pressable>
    </View>
  );
