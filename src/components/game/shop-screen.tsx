import type { FC } from 'react';
import { Text, View } from 'react-native';

import { CurseCard } from '@/components/game/curse-card';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Screen } from '@/components/ui/screen';
import type { CurseTier } from '@/game';

/** Одна карта витрины, уже переведённая на язык интерфейса. */
export type ShopCard = {
  tier: CurseTier;
  name: string;
  description: string;
  priceLabel: string;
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
  /** Категория перевёрнутой карты; null — все лежат лицом (SHOP-03). */
  openTier: CurseTier | null;
  onFlip: (tier: CurseTier) => void;
  onLeave: () => void;
};

/**
 * Магазин (§6 экран 0, §9): отдельный экран перед ловушками, с 3-го раунда.
 * Телефон у ловушечной команды, таймер ловушек здесь ещё не идёт (SHOP-01).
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
  openTier,
  onFlip,
  onLeave,
}) => (
  <Screen isScrollable testID="shop">
    <View className="flex-1 gap-3.5">
      <View className="flex-row items-center justify-between gap-2">
        <Chip label={roundLabel} testID="shop.round" />
        <Chip label={balanceLabel} testID="shop.balance" variant="accent" />
      </View>

      <View className="gap-0.5">
        <Text className="-rotate-1 font-display text-display-sm text-ink">{title}</Text>
        <Text className="font-body text-body-sm text-cocoa">{subtitle}</Text>
      </View>

      {cards.map((card) => (
        <CurseCard
          description={card.description}
          flipHint={flipHint}
          isOpen={openTier === card.tier}
          key={card.tier}
          name={card.name}
          priceLabel={card.priceLabel}
          testID={`shop.card-${card.tier}`}
          tier={card.tier}
          onPress={() => onFlip(card.tier)}
        />
      ))}

      <Text className="font-body text-body-sm text-cocoa">{note}</Text>

      <View className="flex-1" />

      <View className="gap-2">
        <Button label={nextLabel} testID="shop.btn-next" onPress={onLeave} />
        <Button label={skipLabel} testID="shop.btn-skip" variant="ghost" onPress={onLeave} />
      </View>
    </View>
  </Screen>
);
