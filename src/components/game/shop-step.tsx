import type { FC } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LetterPicker } from '@/components/game/letter-picker';
import { ShopScreen } from '@/components/game/shop-screen';
import type { ShopCard } from '@/components/game/shop-screen';
import {
  CURSE_TIERS_ORDER,
  GameConfig,
  canBuyCurse,
  cursePrice,
  buyExtraTrap as mayBuyExtraTrap,
  requiredLetterCount,
  teamDisplayName,
} from '@/game';
import type { ActiveCurse, CurseTier, Team, TeamGameState } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';

type ShopStepProps = {
  /** §9: покупает ловушечная команда — она же держит телефон (SHOP-01). */
  team: Team;
  teamState: TeamGameState;
  round: number;
  /** §9: одно усложнение за ход; null — ещё не покупали. */
  activeCurse: ActiveCurse | null;
  extraTraps: number;
  onBuyCurse: (tier: CurseTier, letters: readonly string[]) => void;
  onBuyExtraTrap: () => void;
  onLeave: () => void;
};

/**
 * Состояние `SHOP` автомата §15: собирает витрину из идентификаторов в
 * подписи локали, держит перевёрнутую карту и выбор запретных букв.
 *
 * Активность кнопок спрашивается у правил (`canBuyCurse`, `buyExtraTrap`), а
 * не вычисляется здесь: цена, лимит докупок и «одно усложнение за ход» — §9,
 * и повторять их в экране значило бы завести второй источник истины.
 */
export const ShopStep: FC<ShopStepProps> = ({
  team,
  teamState,
  round,
  activeCurse,
  extraTraps,
  onBuyCurse,
  onBuyExtraTrap,
  onLeave,
}) => {
  const { t } = useTranslation('shop');
  const teamNames = useTeamNameLists();
  const { t: tRound } = useTranslation('round');
  // SHOP-03: одновременно открыта не больше одной карты.
  const [openTier, setOpenTier] = useState<CurseTier | null>(null);
  // SHOP-05: категория, для которой выбирают буквы; null — выбора нет.
  const [letterTier, setLetterTier] = useState<CurseTier | null>(null);
  const [letters, setLetters] = useState<readonly string[]>([]);

  const cards: readonly ShopCard[] = CURSE_TIERS_ORDER.map((tier) => {
    const curse = teamState.curseOffer[tier];
    const price = cursePrice(curse);

    return {
      tier,
      name: t(`curses.${curse.id}.name`),
      description: t(`curses.${curse.id}.description`),
      priceLabel: t('points', { count: price }),
      buyLabel: t('buy', { price }),
      isBuyDisabled:
        canBuyCurse({
          curse,
          balance: teamState.balance,
          round,
          hasBoughtCurse: activeCurse !== null,
        }) !== null,
    };
  });

  const startPurchase = (tier: CurseTier): void => {
    // §9: «Запретная буква» и «Две буквы» требуют выбора при покупке (SHOP-05).
    if (requiredLetterCount(teamState.curseOffer[tier].id) > 0) {
      setLetters([]);
      setLetterTier(tier);

      return;
    }

    // Карта закрывается: слот уже пополнен новой картой (§9), и оставлять
    // её открытой значило бы показать оборот совсем другого усложнения.
    setOpenTier(null);
    onBuyCurse(tier, []);
  };

  const letterCurse = letterTier === null ? null : teamState.curseOffer[letterTier];
  const neededLetters = letterCurse === null ? 0 : requiredLetterCount(letterCurse.id);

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
          activeCurse === null
            ? null
            : t('bought', { curse: t(`curses.${activeCurse.curse.id}.name`) })
        }
        cards={cards}
        extraTrapBuyLabel={t('extraTrap.buy')}
        extraTrapNote={t('extraTrap.note', { count: GameConfig.maxExtraTraps })}
        extraTrapTitle={t('extraTrap.title', {
          points: t('points', { count: GameConfig.extraTrapPrice }),
        })}
        flipHint={t('flipHint')}
        isExtraTrapDisabled={
          !mayBuyExtraTrap({ balance: teamState.balance, extraTraps, round }).isAllowed
        }
        nextLabel={t('next')}
        note={t('note')}
        openTier={openTier}
        roundLabel={tRound('label', { round })}
        skipLabel={t('skip')}
        subtitle={t('subtitle')}
        title={t('title')}
        onBuyCurse={startPurchase}
        onBuyExtraTrap={onBuyExtraTrap}
        onFlip={(tier) => setOpenTier(openTier === tier ? null : tier)}
        onLeave={onLeave}
      />

      {letterTier !== null && letterCurse !== null && (
        <LetterPicker
          cancelLabel={t('letters.cancel')}
          confirmLabel={t('buy', { price: cursePrice(letterCurse) })}
          isConfirmDisabled={letters.length !== neededLetters}
          letters={t('letters.alphabet').split('')}
          note={t('letters.note', { count: neededLetters })}
          selected={letters}
          testID="shop.letters"
          title={t(`curses.${letterCurse.id}.name`)}
          onCancel={() => setLetterTier(null)}
          onConfirm={() => {
            setOpenTier(null);
            onBuyCurse(letterTier, letters);
            setLetterTier(null);
          }}
          onToggle={toggleLetter}
        />
      )}
    </>
  );
};
