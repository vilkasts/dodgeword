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
  removeExtraMineFromCart,
  removePrankFromCart,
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

  // Причина под погасшим «+»: у круглой кнопки нет места для подписи. Своя
  // карта в корзине тоже гасит «+», но это не отказ, а состояние.
  const reasonFor = (tier: PrankTier): string | null => {
    if (cart.prank?.tier === tier) return t('reasons.inCart');

    const blocked = canAddPrankToCart(cart, tier, context);

    if (blocked === 'PRANK_ALREADY_BOUGHT') return t('reasons.otherInCart');
    if (blocked === 'NOT_ENOUGH_POINTS') return t('reasons.notEnough');

    return null;
  };

  const cards: readonly ShopCard[] = PRANK_TIERS_ORDER.map((tier) => {
    const prank = teamState.prankOffer[tier];
    const name = t(`pranks.${prank.id}.name`);

    return {
      tier,
      id: prank.id,
      name,
      description: t(`pranks.${prank.id}.description`),
      priceLabel: t('points', { count: prankPrice(prank) }),
      isInCart: cart.prank?.tier === tier,
      canAdd: canAddPrankToCart(cart, tier, context) === null,
      reason: reasonFor(tier),
      addLabel: t('add', { prank: name }),
      removeLabel: t('remove', { prank: name }),
    };
  });

  // Карта остаётся перевёрнутой: так видно, что «−» ожил, а «+» погас.
  const putPrank = (tier: PrankTier, chosenLetters: readonly string[]): void => {
    const added = addPrankToCart(cart, tier, chosenLetters, context);

    if (added.isAllowed) setCart(added.cart);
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

  // SHOP-08/09: почему «+» у «Ещё мины» погас — лимит или нехватка очков.
  const extraMineBlocked = canAddExtraMineToCart(cart, context);
  const extraMineReasons: Partial<Record<PurchaseError, string>> = {
    EXTRA_MINES_LIMIT: t('reasons.mineLimit', { count: GameConfig.maxExtraMines }),
    NOT_ENOUGH_POINTS: t('reasons.notEnough'),
  };
  const extraMine = {
    title: t('extraMine.title', { points: t('points', { count: GameConfig.extraMinePrice }) }),
    status:
      cart.extraMines === 0
        ? t('extraMine.note', { count: GameConfig.maxExtraMines })
        : t('extraMine.inCart', { count: cart.extraMines, max: GameConfig.maxExtraMines }),
    count: cart.extraMines,
    reason: extraMineBlocked === null ? null : (extraMineReasons[extraMineBlocked] ?? null),
    canAdd: extraMineBlocked === null,
    addLabel: t('extraMine.add'),
    removeLabel: t('extraMine.remove'),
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

  return (
    <>
      <ShopScreen
        buyerLabel={t('buyer', { team: teamDisplayName(teamNames, team) })}
        cards={cards}
        extraMine={extraMine}
        flipHint={t('flipHint')}
        inCartLabel={t('inCart')}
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
        onAddPrank={startPurchase}
        onRemovePrank={() => setCart(removePrankFromCart(cart))}
        onAddExtraMine={putExtraMine}
        onRemoveExtraMine={() => setCart(removeExtraMineFromCart(cart))}
        onFlip={(tier) => setOpenTier(openTier === tier ? null : tier)}
        onLeave={leave}
        onQuit={onQuit}
        onSkip={() => onCheckout(EMPTY_SHOP_CART)}
      />

      {letterTier !== null && letterPrank !== null && (
        <LetterPicker
          cancelLabel={t('letters.cancel')}
          confirmLabel={t('letters.confirm')}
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
