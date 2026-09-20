import type { FC } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ShopScreen } from '@/components/game/shop-screen';
import type { ShopCard } from '@/components/game/shop-screen';
import { CURSE_TIERS_ORDER, TEAM_NAME_LISTS, cursePrice, teamShortName } from '@/game';
import type { CurseTier, Team, TeamGameState } from '@/game';

type ShopStepProps = {
  /** §9: покупает ловушечная команда — она же держит телефон (SHOP-01). */
  team: Team;
  teamState: TeamGameState;
  round: number;
  onLeave: () => void;
};

/**
 * Состояние `SHOP` автомата §15: собирает витрину из идентификаторов в
 * подписи локали и держит, какая карта перевёрнута.
 *
 * Отдельный шаг, а не ветка маршрута: маршрут остаётся тонким (ARCHITECTURE
 * §4), а перевёрнутая карта — состояние показа, которому нечего делать в
 * снимке партии.
 */
export const ShopStep: FC<ShopStepProps> = ({ team, teamState, round, onLeave }) => {
  const { t } = useTranslation('shop');
  const { t: tRound } = useTranslation('round');
  // SHOP-03: одновременно открыта не больше одной карты.
  const [openTier, setOpenTier] = useState<CurseTier | null>(null);

  const cards: readonly ShopCard[] = CURSE_TIERS_ORDER.map((tier) => {
    const curse = teamState.curseOffer[tier];

    return {
      tier,
      name: t(`curses.${curse.id}.name`),
      description: t(`curses.${curse.id}.description`),
      priceLabel: t('points', { count: cursePrice(curse) }),
    };
  });

  return (
    <ShopScreen
      balanceLabel={t('balance', {
        team: teamShortName(TEAM_NAME_LISTS, team),
        points: t('points', { count: teamState.balance }),
      })}
      cards={cards}
      flipHint={t('flipHint')}
      nextLabel={t('next')}
      note={t('note')}
      openTier={openTier}
      roundLabel={tRound('label', { round })}
      skipLabel={t('skip')}
      subtitle={t('subtitle')}
      title={t('title')}
      onFlip={(tier) => setOpenTier(openTier === tier ? null : tier)}
      onLeave={onLeave}
    />
  );
};
