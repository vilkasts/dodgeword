import type { FC } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LetterPicker } from '@/components/game/letter-picker';
import { PrankIcon } from '@/components/game/prank-icon';
import type { ShopCardNote } from '@/components/game/shop-flip-card';
import { ShopScreen } from '@/components/game/shop-screen';
import type { ShopCardView } from '@/components/game/shop-screen';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MineIcon } from '@/components/ui/mine-icon';
import { SVG_COLORS } from '@/components/ui/svg-colors';
import {
  EMPTY_SHOP_CART,
  PRANK_TIERS_ORDER,
  GameConfig,
  addExtraMineToCart,
  addPrankToCart,
  canAddExtraMineToCart,
  canAddPrankToCart,
  isShopCartEmpty,
  offerCard,
  prankPrice,
  removeExtraMineFromCart,
  removePrankFromCart,
  requiredLetterCount,
  shopCartRemainder,
  teamDisplayName,
} from '@/game';
import type { GameMode, PrankTier, PurchaseError, ShopCart, Team, TeamGameState } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type ShopStepProps = {
  /** §9: покупает минирующая команда — она же держит телефон (SHOP-01). */
  team: Team;
  teamState: TeamGameState;
  round: number;
  /** §5, §9: раунд открытия магазина — свойство режима (правила 1.25). */
  gameMode: GameMode;
  /**
   * Оплатить корзину и уйти к минам (правила 1.20). null — ушли; иначе
   * причина отказа, и ход остался в магазине.
   */
  onCheckout: (cart: ShopCart) => PurchaseError | null;
  /** Крестик в шапке: окно выхода живёт в маршруте, шаг только просит его. */
  onQuit: () => void;
};

/** Ключ карты «Ещё мина» среди открытых: у пакостей ключ — категория. */
const EXTRA_MINE_KEY = 'mine';
type CardKey = PrankTier | typeof EXTRA_MINE_KEY;

const ICON_SIZE = 32;
/** «Ещё мина» — фиксированная опция по цене категории 1 (§9); цвет цены тот же. */
const EXTRA_MINE_PRICE_TIER: PrankTier = 1;

/**
 * Состояние `SHOP` автомата §15: собирает витрину из идентификаторов в
 * подписи локали, держит открытые карты, выбор запретных букв и корзину.
 *
 * Корзина живёт здесь, а не в store: до ухода из магазина ничего не куплено
 * (правила 1.20), и перезапуск честно начинает магазин с пустой (SHOP-13).
 * Что можно положить, спрашивается у правил (`canAddPrankToCart`,
 * `canAddExtraMineToCart`) — цена, лимит и «одна пакость за ход» живут в §9,
 * а не в экране.
 */
export const ShopStep: FC<ShopStepProps> = ({
  team,
  teamState,
  round,
  gameMode,
  onCheckout,
  onQuit,
}) => {
  const { t } = useTranslation('shop');
  const { t: tQuit } = useTranslation('quit');
  const teamNames = useTeamNameLists();
  // SHOP-03: каждая карта переворачивается сама — можно открыть все и сравнить.
  const [openCards, setOpenCards] = useState<readonly CardKey[]>([]);
  // SHOP-05: категория, для которой выбирают буквы; null — выбора нет.
  const [letterTier, setLetterTier] = useState<PrankTier | null>(null);
  const [letters, setLetters] = useState<readonly string[]>([]);
  const [cart, setCart] = useState<ShopCart>(EMPTY_SHOP_CART);
  // SHOP-10: «Дальше» с пустой корзиной спрашивает, а не уводит молча.
  const [isEmptyAsked, setEmptyAsked] = useState(false);

  const context = {
    offer: teamState.prankOffer,
    balance: teamState.balance,
    round,
    gameMode,
    usedTiers: teamState.usedPrankTiers,
  };
  const remainder = shopCartRemainder(cart, context);

  const toggleCard = (key: CardKey): void =>
    setOpenCards((open) =>
      open.includes(key) ? open.filter((item) => item !== key) : [...open, key],
    );

  const putPrank = (tier: PrankTier, chosenLetters: readonly string[]): void => {
    const added = addPrankToCart(cart, tier, chosenLetters, context);

    if (added.isAllowed) setCart(added.cart);
  };

  const startPurchase = (tier: PrankTier): void => {
    // §9: «Запретная буква» и «Две буквы» требуют выбора, прежде чем лечь в
    // корзину (SHOP-05).
    const prank = offerCard(teamState.prankOffer, tier);

    if (prank !== null && requiredLetterCount(prank.id) > 0) {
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

  const hintNote: ShopCardNote = { text: t('flipHint'), tone: 'hint' };

  // Карта пакости недоступна целиком (правила 1.20–1.21), если уже куплена в
  // этой партии, в корзине другая или не хватает очков: серая, но перевернуть
  // и прочитать можно. Своя карта в корзине доступна — на ней «−».
  // Слота категории нет в режиме (EASY, «тройки», правила 1.27) — нет и карты.
  const prankCard = (tier: PrankTier): ShopCardView | null => {
    const prank = offerCard(teamState.prankOffer, tier);

    if (prank === null) return null;

    const name = t(`pranks.${prank.id}.name`);
    const isInCart = cart.prank?.tier === tier;
    const blocked = isInCart ? null : canAddPrankToCart(cart, tier, context);
    const isDisabled = blocked !== null;
    const notes: Partial<Record<PurchaseError, ShopCardNote>> = {
      PRANK_USED: { text: t('reasons.used'), tone: 'muted' },
      PRANK_ALREADY_BOUGHT: { text: t('reasons.otherInCart'), tone: 'muted' },
      NOT_ENOUGH_POINTS: { text: t('reasons.notEnough'), tone: 'danger' },
      // §10 п.5 (правила 1.28): в финале «без жестов» — правило раунда, карта не нужна.
      FINAL_NO_HANDS: { text: t('reasons.finalNoHands'), tone: 'muted' },
    };
    const note: ShopCardNote = isInCart
      ? { text: t('inCart'), tone: 'success' }
      : ((blocked === null ? null : notes[blocked]) ?? hintNote);

    return {
      key: `prank-${tier}`,
      icon: <PrankIcon id={prank.id} isMuted={isDisabled} size={ICON_SIZE} />,
      name,
      priceLabel: t('points', { count: prankPrice(prank) }),
      priceTier: tier,
      description: t(`pranks.${prank.id}.description`),
      status: null,
      note,
      surface: 'card',
      isOpen: openCards.includes(tier),
      isInCart,
      isDisabled,
      canAdd: !isInCart && !isDisabled,
      canRemove: isInCart,
      addLabel: t('add', { prank: name }),
      removeLabel: t('remove', { prank: name }),
      testID: `shop.card-${tier}`,
      onFlip: () => toggleCard(tier),
      onAdd: () => startPurchase(tier),
      onRemove: () => setCart(removePrankFromCart(cart)),
    };
  };

  // «Ещё мина» серая, только если взять нельзя ни одной: мина уже в корзине —
  // карта жива, на ней работает «−», даже когда «+» упёрся в лимит.
  const extraMineCard = (): ShopCardView => {
    const count = cart.extraMines;
    const blocked = canAddExtraMineToCart(cart, context);
    const isDisabled = count === 0 && blocked !== null;
    const note: ShopCardNote =
      count > 0
        ? { text: t('extraMine.inCart', { count }), tone: 'success' }
        : blocked === 'NOT_ENOUGH_POINTS'
          ? { text: t('reasons.notEnough'), tone: 'danger' }
          : hintNote;

    return {
      key: EXTRA_MINE_KEY,
      icon: (
        <MineIcon
          fill={isDisabled ? SVG_COLORS.butter : SVG_COLORS.blast}
          size={ICON_SIZE}
          stroke={isDisabled ? SVG_COLORS.sand : SVG_COLORS.ink}
        />
      ),
      name: t('extraMine.title'),
      priceLabel: t('points', { count: GameConfig.extraMinePrice }),
      priceTier: EXTRA_MINE_PRICE_TIER,
      description: t('extraMine.description', { count: GameConfig.maxExtraMines }),
      status: t('extraMine.status', { count, max: GameConfig.maxExtraMines }),
      note,
      surface: 'blast',
      isOpen: openCards.includes(EXTRA_MINE_KEY),
      isInCart: false,
      isDisabled,
      canAdd: blocked === null,
      canRemove: count > 0,
      addLabel: t('extraMine.add'),
      removeLabel: t('extraMine.remove'),
      testID: 'shop.extra-mine',
      onFlip: () => toggleCard(EXTRA_MINE_KEY),
      onAdd: putExtraMine,
      onRemove: () => setCart(removeExtraMineFromCart(cart)),
    };
  };

  const prankCards = PRANK_TIERS_ORDER.flatMap((tier) => prankCard(tier) ?? []);
  const cards: readonly ShopCardView[] = [...prankCards, extraMineCard()];

  const leave = (): void => {
    // Вопрос здесь дёшев: таймера в магазине нет, никто не торопит, а уйти
    // ни с чем — отдать сопернику ход без пакости (правила 1.20).
    if (isShopCartEmpty(cart)) {
      setEmptyAsked(true);

      return;
    }

    // Отказ здесь недостижим — «+» гаснет ровно там, где отказала бы оплата.
    // Если он всё же случился, корзина честно пустеет, и баланс на экране
    // снова совпадает с настоящим: молча остаться с кнопкой без ответа нельзя.
    if (onCheckout(cart) !== null) setCart(EMPTY_SHOP_CART);
  };

  const letterPrank = letterTier === null ? null : offerCard(teamState.prankOffer, letterTier);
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
        intro={t('intro')}
        nextLabel={t('next')}
        note={t('note')}
        quitLabel={tQuit('confirm')}
        roundLabel={t('roundLabel', { round })}
        title={t('title')}
        wallet={{
          points: remainder,
          unitLabel: t('walletUnit'),
          accessibilityLabel: t('walletA11y', { count: remainder }),
        }}
        onLeave={leave}
        onQuit={onQuit}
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

      {isEmptyAsked && (
        <ConfirmDialog
          closeLabel={t('emptyConfirm.close')}
          confirmLabel={t('emptyConfirm.confirm')}
          note={t('emptyConfirm.note')}
          testID="shop.empty-dialog"
          title={t('emptyConfirm.title')}
          onClose={() => setEmptyAsked(false)}
          onConfirm={() => onCheckout(EMPTY_SHOP_CART)}
        />
      )}
    </>
  );
};
