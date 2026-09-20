import type { FC } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { CloseIcon } from '@/components/ui/close-icon';
import { LockIcon } from '@/components/ui/lock-icon';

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

const LOCK_SIZE = 28;
const CLOSE_SIZE = 22;
const BULLET = '•';

/**
 * Предложение купить дополнение (§14.1): одна покупка открывает всё сразу,
 * поэтому это не витрина, а разговор в одну реплику.
 *
 * Настоящая модалка, а не слой внутри экрана: экран подготовки прокручивается,
 * и слой уехал бы вместе с содержимым вместо того, чтобы стоять по центру.
 * Маршрутом она тоже быть не может — «назад» возвращал бы на предложение.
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
  <Modal animationType="fade" transparent visible onRequestClose={onClose}>
    <View className="flex-1 justify-center bg-ink/40 p-6" testID={testID}>
      {/* Касание мимо карточки закрывает — как и крестик. */}
      <Pressable
        accessibilityLabel={closeLabel}
        accessibilityRole="button"
        className="absolute inset-0"
        testID={`${testID}-backdrop`}
        onPress={onClose}
      />

      <View className="relative -rotate-1">
        <View className="absolute inset-0 translate-x-1 translate-y-1 rounded-card-lg bg-ink" />
        <View className="gap-3 rounded-card-lg border-3 border-ink bg-cream px-5 py-4">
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
        </View>

        {/* Крестик — та же наклейка, что и стрелка «назад» на экранах подготовки. */}
        <View className="absolute right-3 top-3 h-11 w-11">
          <View className="pointer-events-none absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-btn-sm bg-ink" />
          <Pressable
            accessibilityLabel={closeLabel}
            accessibilityRole="button"
            className="h-11 w-11 items-center justify-center rounded-btn-sm border-2 border-ink bg-card"
            testID={`${testID}-close`}
            onPress={onClose}
          >
            <CloseIcon size={CLOSE_SIZE} />
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>
);
