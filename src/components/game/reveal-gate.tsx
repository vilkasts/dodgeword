import type { FC, ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Cat } from '@/components/ui/cat';

type RevealGateProps = {
  /** §2 RevealGate: раскрыта ли шторка; приходит из `turn.revealedAt` экрана. */
  isRevealed: boolean;
  title: string;
  note: string;
  buttonLabel: string;
  /** Надпись на чипе рубашки — «секретно!». */
  secretLabel: string;
  testID: string;
  /**
   * Секрет **функцией**, а не узлом: узел вычислился бы у вызывающего и до
   * касания уже лежал бы в дереве — INV-09 запрещает именно это, а не показ.
   */
  children: () => ReactNode;
  onReveal: () => void;
};

const CAT_SIZE = 110;
/** Рубашка: точки вместо слова. Блюр из макета не воспроизводим — см. PLAN 6.1.2. */
const SECRET_PLACEHOLDER = '• • •';

/**
 * Шторка (§6, «правило шторки»): любой экран с секретом открывается скрытым,
 * показывает его только явное касание, и от этого момента (`revealedAt`)
 * считаются все таймеры экрана — TRAP-08, EXPL-01, JUDGE-01.
 *
 * Сам момент фиксирует экран через `reveal()` в store: шторка тупая, она
 * лишь сообщает о касании.
 */
export const RevealGate: FC<RevealGateProps> = ({
  isRevealed,
  title,
  note,
  buttonLabel,
  secretLabel,
  testID,
  children,
  onReveal,
}) => {
  if (isRevealed) return <>{children()}</>;

  return (
    <View className="items-center gap-4" testID={testID}>
      <Cat mood="covered" size={CAT_SIZE} />

      <View className="relative -rotate-1">
        {/* Тень — отдельным слоем, как в card.tsx: box-shadow NativeWind не переживает. */}
        <View className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-card-lg bg-ink" />
        <View className="items-center rounded-card-lg border-2 border-ink bg-card px-12 py-10">
          <Text className="font-display text-display-lg text-sand">{SECRET_PLACEHOLDER}</Text>
        </View>
        <View className="absolute -bottom-3.5 right-4 rotate-2 rounded-full bg-ink px-3.5 py-1.5">
          <Text className="font-body-extrabold text-body-sm text-butter">{secretLabel}</Text>
        </View>
      </View>

      <View className="items-center gap-1.5">
        <Text className="text-center font-body-extrabold text-body-lg text-ink">{title}</Text>
        <Text className="text-center font-body text-sm text-cocoa">{note}</Text>
      </View>

      <View className="w-full">
        <Button label={buttonLabel} testID={`${testID}-button`} onPress={onReveal} />
      </View>
    </View>
  );
};
