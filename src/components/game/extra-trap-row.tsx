import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';

type ExtraTrapRowProps = {
  title: string;
  note: string;
  /** Подпись кнопки-плюса для скринридера. */
  buyLabel: string;
  isDisabled: boolean;
  onBuy: () => void;
};

const PLUS = '+';

/**
 * Докупка поля ловушки (§9, SHOP-08): фиксированная опция экрана, не карта, —
 * поэтому и выглядит иначе: пунктирная рамка вместо «наклейки».
 */
export const ExtraTrapRow: FC<ExtraTrapRowProps> = ({
  title,
  note,
  buyLabel,
  isDisabled,
  onBuy,
}) => (
  <View className="flex-row items-center justify-between gap-3 rounded-btn-sm border-2 border-dashed border-sand bg-card px-4 py-3">
    <View className="flex-1 gap-0.5">
      <Text className="font-body-extrabold text-body-md text-ink">{title}</Text>
      <Text className="font-body text-body-sm text-cocoa">{note}</Text>
    </View>

    {isDisabled ? (
      <View
        className="h-11 w-11 items-center justify-center rounded-full border-2 border-sand bg-butter"
        key="off"
      >
        <Text className="font-body-extrabold text-display-sm text-sand">{PLUS}</Text>
      </View>
    ) : (
      <Pressable
        accessibilityLabel={buyLabel}
        accessibilityRole="button"
        className="h-11 w-11 items-center justify-center rounded-full border-2 border-ink bg-card"
        key="on"
        testID="shop.btn-extra-trap"
        onPress={onBuy}
      >
        <Text className="font-body-extrabold text-display-sm text-ink">{PLUS}</Text>
      </Pressable>
    )}
  </View>
);
