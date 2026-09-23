import type { FC } from 'react';
import { Text, View } from 'react-native';

import { ExtraMineRow } from '@/components/game/extra-mine-row';
import { PrankCard } from '@/components/game/prank-card';
import { ShopWallet } from '@/components/game/shop-wallet';
import { Button } from '@/components/ui/button';
import { CloseButton } from '@/components/ui/close-button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import type { PrankId, PrankTier } from '@/game';

/** Одна карта витрины, уже переведённая на язык интерфейса. */
export type ShopCard = {
  tier: PrankTier;
  id: PrankId;
  name: string;
  description: string;
  priceLabel: string;
  isInCart: boolean;
  /** «+» доступен (правила 1.20): спрошено у `canAddPrankToCart`. */
  canAdd: boolean;
  /** Почему «+» не нажимается; null — объяснять нечего. */
  reason: string | null;
  addLabel: string;
  removeLabel: string;
};

type ShopScreenProps = {
  /** Ярлык-капс шапки: «РАУНД 3». */
  roundLabel: string;
  /** Заголовок: «Магазин пакостей». */
  title: string;
  /** Подпись под заголовком: «закупаются Хитрые Совы» — чей магазин (§4). */
  buyerLabel: string;
  /** Подпись крестика: выход один — из партии. */
  quitLabel: string;
  /** Остаток после корзины (правила 1.20) — монета в шапке. */
  wallet: { points: number; unitLabel: string; accessibilityLabel: string };
  /** Строка под шапкой: одна пакость за ход, платить на выходе. */
  intro: string;
  /** Пояснение внизу: некупленные карты ждут следующего раунда (§9). */
  note: string;
  flipHint: string;
  inCartLabel: string;
  nextLabel: string;
  skipLabel: string;
  cards: readonly ShopCard[];
  /** «Ещё мина»: счётчик в корзине и готовые подписи (правила 1.20, SHOP-08). */
  extraMine: {
    title: string;
    status: string;
    count: number;
    reason: string | null;
    canAdd: boolean;
    addLabel: string;
    removeLabel: string;
  };
  onAddPrank: (tier: PrankTier) => void;
  onRemovePrank: () => void;
  onAddExtraMine: () => void;
  onRemoveExtraMine: () => void;
  /** Категория перевёрнутой карты; null — все лежат лицом (SHOP-03). */
  openTier: PrankTier | null;
  onFlip: (tier: PrankTier) => void;
  onLeave: () => void;
  onQuit: () => void;
  /** «Пропустить»: уйти, ничего не оплатив, даже если корзина не пуста. */
  onSkip: () => void;
};

/**
 * Магазин (§6 экран 0, §9): отдельный экран перед минами, с 3-го раунда.
 * Телефон у минирующей команды, таймер мин здесь ещё не идёт (SHOP-01).
 *
 * Какая карта перевёрнута — состояние показа, поэтому живёт в шаге выше, а
 * не в самой карте: одновременно открыта не больше одной.
 */
export const ShopScreen: FC<ShopScreenProps> = ({
  roundLabel,
  title,
  buyerLabel,
  quitLabel,
  wallet,
  intro,
  note,
  flipHint,
  inCartLabel,
  nextLabel,
  skipLabel,
  cards,
  extraMine,
  openTier,
  onFlip,
  onAddPrank,
  onRemovePrank,
  onAddExtraMine,
  onRemoveExtraMine,
  onLeave,
  onQuit,
  onSkip,
}) => (
  <Screen isScrollable testID="shop">
    <View className="flex-1 gap-3.5">
      <ScreenHeader
        action={
          <CloseButton accessibilityLabel={quitLabel} testID="shop.btn-quit" onPress={onQuit} />
        }
        aside={
          <ShopWallet
            accessibilityLabel={wallet.accessibilityLabel}
            points={wallet.points}
            testID="shop.balance"
            unitLabel={wallet.unitLabel}
          />
        }
        label={roundLabel}
        subtitle={buyerLabel}
        title={title}
        titleTestID="shop.title"
      />

      <Text className="font-body text-body-sm text-cocoa">{intro}</Text>

      {cards.map((card) => (
        <PrankCard
          addLabel={card.addLabel}
          canAdd={card.canAdd}
          description={card.description}
          flipHint={flipHint}
          id={card.id}
          inCartLabel={inCartLabel}
          isInCart={card.isInCart}
          isOpen={openTier === card.tier}
          key={card.tier}
          name={card.name}
          priceLabel={card.priceLabel}
          reason={card.reason}
          removeLabel={card.removeLabel}
          testID={`shop.card-${card.tier}`}
          tier={card.tier}
          onAdd={() => onAddPrank(card.tier)}
          onFlip={() => onFlip(card.tier)}
          onRemove={onRemovePrank}
        />
      ))}

      <ExtraMineRow
        addLabel={extraMine.addLabel}
        canAdd={extraMine.canAdd}
        count={extraMine.count}
        reason={extraMine.reason}
        removeLabel={extraMine.removeLabel}
        status={extraMine.status}
        title={extraMine.title}
        onAdd={onAddExtraMine}
        onRemove={onRemoveExtraMine}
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
