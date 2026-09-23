import type { FC } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LetterPicker } from '@/components/game/letter-picker';
import { ShopScreen } from '@/components/game/shop-screen';
import type { ShopCard } from '@/components/game/shop-screen';
import {
  EMPTY_SHOP_CART,
  PRANK_TIERS_ORDER,
  GameConfig,
  addExtraMineToCart,
  addPrankToCart,
  canAddExtraMineToCart,
  canAddPrankToCart,
  prankPrice,
  requiredLetterCount,
  shopCartRemainder,
  teamDisplayName,
} from '@/game';
import type { PrankTier, PurchaseError, ShopCart, Team, TeamGameState } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type ShopStepProps = {
  /** §9: покупает минирующая команда — она же держит телефон (SHOP-01). */
  team: Team;
  teamState: TeamGameState;
  round: number;
  /**
   * Оплатить корзину и уйти к минам (правила 1.20). null — ушли; иначе
   * причина отказа, и ход остался в магазине.
   */
  onCheckout: (cart: ShopCart) => PurchaseError | null;
  /** Крестик в шапке: окно выхода живёт в маршруте, шаг только просит его. */
  onQuit: () => void;
};

/**
 * Состояние `SHOP` автомата §15: собирает витрину из идентификаторов в
 * подписи локали, держит перевёрнутую карту, выбор запретных букв и корзину.
 *
 * Корзина живёт здесь, а не в store: до ухода из магазина ничего не куплено
 * (правила 1.20), и перезапуск честно начинает магазин с пустой (SHOP-13).
 * Что можно положить, спрашивается у правил (`canAddPrankToCart`,
 * `canAddExtraMineToCart`) — цена, лимит и «одна пакость за ход» живут в §9,
 * а не в экране.
 */
export const ShopStep: FC<ShopStepProps> = ({ team, teamState, round, onCheckout, onQuit }) => {
  const { t } = useTranslation('shop');
  const { t: tQuit } = useTranslation('quit');
  const teamNames = useTeamNameLists();
  // SHOP-03: одновременно открыта не больше одной карты.
  const [openTier, setOpenTier] = useState<PrankTier | null>(null);
  // SHOP-05: категория, для которой выбирают буквы; null — выбора нет.
  const [letterTier, setLetterTier] = useState<PrankTier | null>(null);
  const [letters, setLetters] = useState<readonly string[]>([]);
  const [cart, setCart] = useState<ShopCart>(EMPTY_SHOP_CART);

  const context = { offer: teamState.prankOffer, balance: teamState.balance, round };
  const remainder = shopCartRemainder(cart, context);

  const cards: readonly ShopCard[] = PRANK_TIERS_ORDER.map((tier) => {
    const prank = teamState.prankOffer[tier];
    const price = prankPrice(prank);

    return {
      tier,
      name: t(`pranks.${prank.id}.name`),
      description: t(`pranks.${prank.id}.description`),
      priceLabel: t('points', { count: price }),
      buyLabel: t('buy', { price }),
      isBuyDisabled: canAddPrankToCart(cart, tier, context) !== null,
    };
  });

  const putPrank = (tier: PrankTier, chosenLetters: readonly string[]): void => {
    const added = addPrankToCart(cart, tier, chosenLetters, context);

    if (!added.isAllowed) return;

    setCart(added.cart);
    setOpenTier(null);
  };

  const startPurchase = (tier: PrankTier): void => {
    // §9: «Запретная буква» и «Две буквы» требуют выбора, прежде чем лечь в
    // корзину (SHOP-05).
    if (requiredLetterCount(teamState.prankOffer[tier].id) > 0) {
      setLetters([]);
      setLetterTier(tier);

      return;
    }

    putPrank(tier, []);
  };

  const putExtraMine = (): void => {
    const added = addExtraMineToCart(cart, context);

    if (added.isAllowed) setCart(added.cart);
  };

  const leave = (): void => {
    // Отказ здесь недостижим — «+» гаснет ровно там, где отказала бы оплата.
    // Если он всё же случился, корзина честно пустеет, и баланс на экране
    // снова совпадает с настоящим: молча остаться с кнопкой без ответа нельзя.
    if (onCheckout(cart) !== null) setCart(EMPTY_SHOP_CART);
  };

  const letterPrank = letterTier === null ? null : teamState.prankOffer[letterTier];
  const neededLetters = letterPrank === null ? 0 : requiredLetterCount(letterPrank.id);

  const toggleLetter = (letter: string): void =>
    setLetters((chosen) => {
      if (chosen.includes(letter)) return chosen.filter((item) => item !== letter);
      // Набрали сколько нужно — следующая буква вытесняет самую раннюю.
      if (chosen.length >= neededLetters) return [...chosen.slice(1), letter];

      return [...chosen, letter];
    });

  const cartPrank = cart.prank === null ? null : teamState.prankOffer[cart.prank.tier];

  return (
    <>
      <ShopScreen
        buyerLabel={t('buyer', { team: teamDisplayName(teamNames, team) })}
        boughtLabel={
          cartPrank === null ? null : t('bought', { prank: t(`pranks.${cartPrank.id}.name`) })
        }
        cards={cards}
        extraMineBuyLabel={t('extraMine.buy')}
        extraMineNote={t('extraMine.note', { count: GameConfig.maxExtraMines })}
        extraMineTitle={t('extraMine.title', {
          points: t('points', { count: GameConfig.extraMinePrice }),
        })}
        flipHint={t('flipHint')}
        isExtraMineDisabled={canAddExtraMineToCart(cart, context) !== null}
        nextLabel={t('next')}
        note={t('note')}
        openTier={openTier}
        intro={t('intro')}
        quitLabel={tQuit('confirm')}
        roundLabel={t('roundLabel', { round })}
        skipLabel={t('skip')}
        title={t('title')}
        wallet={{
          points: remainder,
          unitLabel: t('walletUnit', { count: remainder }),
          accessibilityLabel: t('walletA11y', { count: remainder }),
        }}
        onBuyPrank={startPurchase}
        onBuyExtraMine={putExtraMine}
        onFlip={(tier) => setOpenTier(openTier === tier ? null : tier)}
        onLeave={leave}
        onQuit={onQuit}
        onSkip={() => onCheckout(EMPTY_SHOP_CART)}
      />

      {letterTier !== null && letterPrank !== null && (
        <LetterPicker
          cancelLabel={t('letters.cancel')}
          confirmLabel={t('buy', { price: prankPrice(letterPrank) })}
          isConfirmDisabled={letters.length !== neededLetters}
          letters={t('letters.alphabet').split('')}
          note={t('letters.note', { count: neededLetters })}
          selected={letters}
          testID="shop.letters"
          title={t(`pranks.${letterPrank.id}.name`)}
          onCancel={() => setLetterTier(null)}
          onConfirm={() => {
            putPrank(letterTier, letters);
            setLetterTier(null);
          }}
          onToggle={toggleLetter}
        />
      )}
    </>
  );
};
