import type { FC } from 'react';
import { Text, View } from 'react-native';

type ShopWalletProps = {
  /** Остаток после корзины (правила 1.20): меняется с каждым «+» и «−». */
  points: number;
  /** Подпись под монетой — слово в нужной форме: «очко», «очка», «очков». */
  unitLabel: string;
  /** Целиком для скринридера: «Осталось очков: 4». */
  accessibilityLabel: string;
  testID: string;
};

/**
 * Баланс магазина (§6 экран 0): не бейдж, а монета-наклейка в шапке. Здесь
 * очки тратят, и остаток решает, что ещё по карману, — число должно читаться
 * с первого взгляда, крупнее подписей вокруг.
 *
 * Наклон постоянный: класс трансформации у смонтированного узла не меняется
 * (nativewind#1536), меняется только текст числа.
 */
export const ShopWallet: FC<ShopWalletProps> = ({
  points,
  unitLabel,
  accessibilityLabel,
  testID,
}) => (
  <View
    accessibilityLabel={accessibilityLabel}
    accessible
    className="items-center gap-1"
    testID={testID}
  >
    <View className="relative h-14 w-14 -rotate-6">
      {/* Тень — отдельным слоем, как у всех наклеек: box-shadow NativeWind не переживает. */}
      <View className="pointer-events-none absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-full bg-ink" />
      <View className="h-14 w-14 items-center justify-center rounded-full border-2 border-ink bg-honey">
        {/* Внутренний ободок делает круг монетой, а не кнопкой. */}
        <View className="pointer-events-none absolute inset-1 rounded-full border-1.5 border-ink" />
        <Text className="font-display text-display-sm text-ink">{points}</Text>
      </View>
    </View>
    <Text className="font-body-extrabold text-label text-cocoa">{unitLabel}</Text>
  </View>
);
