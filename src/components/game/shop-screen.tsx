import type { ComponentProps, FC } from 'react';
import { Text, View } from 'react-native';

import { ShopFlipCard } from '@/components/game/shop-flip-card';
import { ShopWallet } from '@/components/game/shop-wallet';
import { Button } from '@/components/ui/button';
import { CloseButton } from '@/components/ui/close-button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';

/** Карта витрины, уже собранная шагом: пакость или «Ещё мина» (правила 1.20). */
export type ShopCardView = ComponentProps<typeof ShopFlipCard> & { key: string };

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
  nextLabel: string;
  /** Три пакости витрины и «Ещё мина» последней — одна и та же карта. */
  cards: readonly ShopCardView[];
  onLeave: () => void;
  onQuit: () => void;
};

/**
 * Магазин (§6 экран 0, §9): отдельный экран перед минами, с 3-го раунда.
 * Телефон у минирующей команды, таймер мин здесь ещё не идёт (SHOP-01).
 */
export const ShopScreen: FC<ShopScreenProps> = ({
  roundLabel,
  title,
  buyerLabel,
  quitLabel,
  wallet,
  intro,
  note,
  nextLabel,
  cards,
  onLeave,
  onQuit,
}) => (
  <Screen isScrollable testID="shop">
    <View className="flex-1 gap-3">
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

      {cards.map(({ key, ...card }) => (
        <ShopFlipCard key={key} {...card} />
      ))}

      <Text className="font-body text-body-sm text-cocoa">{note}</Text>

      <View className="flex-1" />

      {/* Выход вперёд один (правила 1.20): вторая кнопка «Пропустить» рядом
          приглашала уйти, не заглянув в витрину. Пустую корзину переспрашивает
          шаг выше. */}
      <Button label={nextLabel} testID="shop.btn-next" onPress={onLeave} />
    </View>
  </Screen>
);
