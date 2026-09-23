import type { FC } from 'react';
import { Text, View } from 'react-native';

import { PrankCard } from '@/components/game/prank-card';
import { ExtraMineRow } from '@/components/game/extra-mine-row';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Screen } from '@/components/ui/screen';
import type { PrankTier } from '@/game';

/** Одна карта витрины, уже переведённая на язык интерфейса. */
export type ShopCard = {
  tier: PrankTier;
  name: string;
  description: string;
  priceLabel: string;
  buyLabel: string;
  /** SHOP-09: очков не хватает или пакость за ход уже куплена. */
  isBuyDisabled: boolean;
};

type ShopScreenProps = {
  roundLabel: string;
  balanceLabel: string;
  title: string;
  subtitle: string;
  /** Пояснение внизу: некупленные карты ждут следующего раунда (§9). */
  note: string;
  flipHint: string;
  nextLabel: string;
  skipLabel: string;
  cards: readonly ShopCard[];
  /** «Куплено: Шёпотом» — пакость в корзине; null, пока её нет (§9, одна за ход). */
  boughtLabel: string | null;
  extraMineTitle: string;
  extraMineNote: string;
  extraMineBuyLabel: string;
  isExtraMineDisabled: boolean;
  onBuyPrank: (tier: PrankTier) => void;
  onBuyExtraMine: () => void;
  /** Категория перевёрнутой карты; null — все лежат лицом (SHOP-03). */
  openTier: PrankTier | null;
  onFlip: (tier: PrankTier) => void;
  onLeave: () => void;
  /** «Пропустить»: уйти, ничего не оплатив, даже если корзина не пуста. */
  onSkip: () => void;
};

/**
 * Магазин (§6 экран 0, §9): отдельный экран перед минами, с 3-го раунда.
 * Телефон у минирующей команды, таймер мин здесь ещё не идёт (SHOP-01).
 *
 * Какая карта перевёрнута — состояние показа, поэтому живёт в экране выше
 * (хабе), а не в самой карте: одновременно открыта не больше одной.
 */
export const ShopScreen: FC<ShopScreenProps> = ({
  roundLabel,
  balanceLabel,
  title,
  subtitle,
  note,
  flipHint,
  nextLabel,
  skipLabel,
  cards,
  boughtLabel,
  extraMineTitle,
  extraMineNote,
  extraMineBuyLabel,
  isExtraMineDisabled,
  openTier,
  onFlip,
  onBuyPrank,
  onBuyExtraMine,
  onLeave,
  onSkip,
}) => (
  <Screen isScrollable testID="shop">
    <View className="flex-1 gap-3.5">
      <View className="flex-row items-center justify-between gap-2">
        <Chip label={roundLabel} testID="shop.round" />
        <Chip label={balanceLabel} testID="shop.balance" variant="accent" />
      </View>

      <View className="flex-row">
        {boughtLabel !== null && <Chip label={boughtLabel} testID="shop.bought" variant="dark" />}
      </View>

      <View className="gap-0.5">
        <Text className="-rotate-1 font-display text-display-sm text-ink">{title}</Text>
        <Text className="font-body text-body-sm text-cocoa">{subtitle}</Text>
      </View>

      {cards.map((card) => (
        <PrankCard
          buyLabel={card.buyLabel}
          description={card.description}
          flipHint={flipHint}
          isBuyDisabled={card.isBuyDisabled}
          isOpen={openTier === card.tier}
          key={card.tier}
          name={card.name}
          priceLabel={card.priceLabel}
          testID={`shop.card-${card.tier}`}
          tier={card.tier}
          onBuy={() => onBuyPrank(card.tier)}
          onPress={() => onFlip(card.tier)}
        />
      ))}

      <ExtraMineRow
        buyLabel={extraMineBuyLabel}
        isDisabled={isExtraMineDisabled}
        note={extraMineNote}
        title={extraMineTitle}
        onBuy={onBuyExtraMine}
      />

      <Text className="font-body text-body-sm text-cocoa">{note}</Text>

      <View className="flex-1" />

      <View className="gap-2">
        <Button label={nextLabel} testID="shop.btn-next" onPress={onLeave} />
        <Button label={skipLabel} testID="shop.btn-skip" variant="ghost" onPress={onSkip} />
      </View>
    </View>
  </Screen>
);
