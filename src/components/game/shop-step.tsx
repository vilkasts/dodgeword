import type { FC } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LetterPicker } from '@/components/game/letter-picker';
import { ShopScreen } from '@/components/game/shop-screen';
import type { ShopCard } from '@/components/game/shop-screen';
import {
  PRANK_TIERS_ORDER,
  GameConfig,
  canBuyPrank,
  prankPrice,
  buyExtraMine as mayBuyExtraMine,
  requiredLetterCount,
  teamDisplayName,
} from '@/game';
import type { ActivePrank, PrankTier, Team, TeamGameState } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type ShopStepProps = {
  /** §9: покупает минирующая команда — она же держит телефон (SHOP-01). */
  team: Team;
  teamState: TeamGameState;
  round: number;
  /** §9: одна пакость за ход; null — ещё не покупали. */
  activePrank: ActivePrank | null;
  extraMines: number;
  onBuyPrank: (tier: PrankTier, letters: readonly string[]) => void;
  onBuyExtraMine: () => void;
  onLeave: () => void;
};

/**
 * Состояние `SHOP` автомата §15: собирает витрину из идентификаторов в
 * подписи локали, держит перевёрнутую карту и выбор запретных букв.
 *
 * Активность кнопок спрашивается у правил (`canBuyPrank`, `buyExtraMine`), а
 * не вычисляется здесь: цена, лимит докупок и «одна пакость за ход» — §9,
 * и повторять их в экране значило бы завести второй источник истины.
 */
export const ShopStep: FC<ShopStepProps> = ({
  team,
  teamState,
  round,
  activePrank,
  extraMines,
  onBuyPrank,
  onBuyExtraMine,
  onLeave,
}) => {
  const { t } = useTranslation('shop');
  const teamNames = useTeamNameLists();
  const { t: tRound } = useTranslation('round');
  // SHOP-03: одновременно открыта не больше одной карты.
  const [openTier, setOpenTier] = useState<PrankTier | null>(null);
  // SHOP-05: категория, для которой выбирают буквы; null — выбора нет.
  const [letterTier, setLetterTier] = useState<PrankTier | null>(null);
  const [letters, setLetters] = useState<readonly string[]>([]);

  const cards: readonly ShopCard[] = PRANK_TIERS_ORDER.map((tier) => {
    const prank = teamState.prankOffer[tier];
    const price = prankPrice(prank);

    return {
      tier,
      name: t(`pranks.${prank.id}.name`),
      description: t(`pranks.${prank.id}.description`),
      priceLabel: t('points', { count: price }),
      buyLabel: t('buy', { price }),
      isBuyDisabled:
        canBuyPrank({
          prank,
          balance: teamState.balance,
          round,
          hasBoughtPrank: activePrank !== null,
        }) !== null,
    };
  });

  const startPurchase = (tier: PrankTier): void => {
    // §9: «Запретная буква» и «Две буквы» требуют выбора при покупке (SHOP-05).
    if (requiredLetterCount(teamState.prankOffer[tier].id) > 0) {
      setLetters([]);
      setLetterTier(tier);

      return;
    }

    // Карта закрывается: слот уже пополнен новой картой (§9), и оставлять
    // её открытой значило бы показать оборот совсем другой пакости.
    setOpenTier(null);
    onBuyPrank(tier, []);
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
        balanceLabel={t('balance', {
          team: teamDisplayName(teamNames, team),
          points: t('points', { count: teamState.balance }),
        })}
        boughtLabel={
          activePrank === null
            ? null
            : t('bought', { prank: t(`pranks.${activePrank.prank.id}.name`) })
        }
        cards={cards}
        extraMineBuyLabel={t('extraMine.buy')}
        extraMineNote={t('extraMine.note', { count: GameConfig.maxExtraMines })}
        extraMineTitle={t('extraMine.title', {
          points: t('points', { count: GameConfig.extraMinePrice }),
        })}
        flipHint={t('flipHint')}
        isExtraMineDisabled={
          !mayBuyExtraMine({ balance: teamState.balance, extraMines, round }).isAllowed
        }
        nextLabel={t('next')}
        note={t('note')}
        openTier={openTier}
        roundLabel={tRound('label', { round })}
        skipLabel={t('skip')}
        subtitle={t('subtitle')}
        title={t('title')}
        onBuyPrank={startPurchase}
        onBuyExtraMine={onBuyExtraMine}
        onFlip={(tier) => setOpenTier(openTier === tier ? null : tier)}
        onLeave={onLeave}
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
            setOpenTier(null);
            onBuyPrank(letterTier, letters);
            setLetterTier(null);
          }}
          onToggle={toggleLetter}
        />
      )}
    </>
  );
};
