import { useTranslation } from 'react-i18next';

import type { ActivePrank } from '@/game';

export type PrankCardContent = {
  label: string;
  name: string;
  description: string;
  /**
   * Запретные буквы (§9, SHOP-05) — уже в кавычках языка («К», “K”); у
   * пакостей без букв — пусто, строки нет.
   */
  letters: readonly string[];
  lettersLabel: string;
  /** Между буквами у «Двух букв»: « и », « and » — союз решает язык. */
  lettersJoin: string;
};

/**
 * Что показывает карточка пакости этого хода — одно место на экраны
 * объясняющего и судьи. Буквы берутся из купленной пакости как есть: их
 * выбрали в магазине до того, как минирующие увидели слово (§9, §15).
 */
export const usePrankCard = (
  activePrank: ActivePrank | null,
  label: string,
): PrankCardContent | null => {
  const { t } = useTranslation('shop');

  if (activePrank === null) return null;

  return {
    label,
    name: t(`pranks.${activePrank.prank.id}.name`),
    description: t(`pranks.${activePrank.prank.id}.description`),
    letters: activePrank.letters.map((letter) => t('forbiddenLetter', { letter })),
    lettersLabel: t('forbiddenLettersLabel'),
    lettersJoin: t('forbiddenLettersJoin'),
  };
};
