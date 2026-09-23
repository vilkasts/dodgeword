import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from './button';
import { LockIcon } from './lock-icon';
import { ModalCard } from './modal-card';

type AddonOfferProps = {
  title: string;
  note: string;
  /** Что входит в дополнение — по строке на пункт. */
  items: readonly string[];
  buyLabel: string;
  closeLabel: string;
  /** Показывается вместо покупки, пока сторовые платежи не подключены. */
  soonLabel: string | null;
  onBuy: () => void;
  onClose: () => void;
  testID: string;
};

/**
 * Что входит в дополнение — ключи строк `common.addon.items.*`, по порядку.
 * Один перечень на все места, где предлагают дополнение: список в окне не
 * должен разъехаться между экранами (§14.1).
 */
export const ADDON_ITEMS = ['packs', 'hard', 'mines'] as const;

const LOCK_SIZE = 28;
const BULLET = '•';

/**
 * Предложение купить дополнение (§14.1): одна покупка открывает всё сразу,
 * поэтому это не витрина, а разговор в одну реплику.
 *
 * Живёт в `ui`, а не рядом с экраном подготовки: замок нажимают и в списках
 * подготовки, и в наборах слов на экране настроек, а предложение должно быть
 * одно — §14.1 требует, чтобы платный контент был заперт в одном месте.
 */
export const AddonOffer: FC<AddonOfferProps> = ({
  title,
  note,
  items,
  buyLabel,
  closeLabel,
  soonLabel,
  onBuy,
  onClose,
  testID,
}) => (
  <ModalCard closeLabel={closeLabel} testID={testID} onClose={onClose}>
    <View className="flex-row items-center gap-2.5 pr-12">
      <LockIcon size={LOCK_SIZE} />
      <Text className="flex-1 font-display text-display-sm text-ink">{title}</Text>
    </View>

    <Text className="font-body text-body-md text-cocoa">{note}</Text>

    <View className="gap-1.5 rounded-btn-sm border-2 border-ink bg-card px-4 py-3">
      {items.map((item) => (
        <Text className="font-body-bold text-body-md text-ink" key={item}>
          {BULLET} {item}
        </Text>
      ))}
    </View>

    {soonLabel !== null && (
      <Text
        className="text-center font-body-bold text-body-sm text-tomato-deep"
        testID={`${testID}-soon`}
      >
        {soonLabel}
      </Text>
    )}

    <Button label={buyLabel} testID={`${testID}-buy`} onPress={onBuy} />
  </ModalCard>
);
