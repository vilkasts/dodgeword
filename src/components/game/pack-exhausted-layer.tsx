import type { FC } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ADDON_ITEMS, AddonOffer } from '@/components/ui/addon-offer';
import { PackExhaustedDialog } from '@/components/ui/pack-exhausted-dialog';

type PackExhaustedLayerProps = {
  /** Название исчерпанного набора — из самого набора, не из локали (§14). */
  packName: string;
  isAddonUnlocked: boolean;
  /** Сбросить использованные слова набора и повторить прерванное действие. */
  onReset: () => void;
  onClose: () => void;
  testID: string;
};

/**
 * Слой «слова кончились» (WORDS-04): один на старт партии и на переход к
 * следующему ходу — исчерпание случается там, где берут слово, а предлагать
 * выход должно одно и то же окно.
 *
 * «Открыть все наборы» ведёт в то же предложение дополнения, что и замки в
 * списках (§14.1); закрыли предложение — вернулись к выбору, а не на экран:
 * вопрос «что делать без слов» так и не решён.
 */
export const PackExhaustedLayer: FC<PackExhaustedLayerProps> = ({
  packName,
  isAddonUnlocked,
  onReset,
  onClose,
  testID,
}) => {
  const { t } = useTranslation('common');
  const [isOfferShown, setOfferShown] = useState(false);
  const [isSoonShown, setSoonShown] = useState(false);

  if (isOfferShown) {
    return (
      <AddonOffer
        buyLabel={t('addon.buy')}
        closeLabel={t('addon.close')}
        items={ADDON_ITEMS.map((item) => t(`addon.items.${item}`))}
        note={t('addon.note')}
        // Платежи стора — этап 10 плана; до него честнее сказать, чем открыть даром.
        soonLabel={isSoonShown ? t('addon.soon') : null}
        testID={`${testID}-addon-offer`}
        title={t('addon.title')}
        onBuy={() => setSoonShown(true)}
        onClose={() => setOfferShown(false)}
      />
    );
  }

  return (
    <PackExhaustedDialog
      closeLabel={t('packExhausted.close')}
      note={
        isAddonUnlocked
          ? t('packExhausted.noteUnlocked', { pack: packName })
          : t('packExhausted.note', { pack: packName })
      }
      resetLabel={t('packExhausted.reset')}
      testID={testID}
      title={t('packExhausted.title')}
      unlockLabel={isAddonUnlocked ? null : t('packExhausted.unlock')}
      onClose={onClose}
      onReset={onReset}
      onUnlock={() => setOfferShown(true)}
    />
  );
};
