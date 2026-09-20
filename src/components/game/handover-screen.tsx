import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Cat } from '@/components/ui/cat';
import { Screen } from '@/components/ui/screen';

type HandoverScreenProps = {
  /** «Передай телефон команде» — адресат идёт следующей строкой (§4, именительный падеж). */
  passToLabel: string;
  teamName: string;
  /** «Объясняет Кит 1»; null на заслонке перед судьёй — там адресат вся команда. */
  explainerLine: string | null;
  note: string;
  tapLabel: string;
  onPass: () => void;
};

const CAT_SIZE = 130;

/**
 * Заслонка передачи телефона (§6, HAND-01/02). Экран целиком медовый и не
 * несёт **никакой** игровой информации, кроме адресата: INV-06 запрещает даже
 * счёт — телефон в этот момент видят обе команды.
 *
 * Касание в любом месте ведёт дальше: тёмная плашка внизу — подсказка, а не
 * мишень; попадать пальцем в кнопку, передавая телефон, неудобно.
 */
export const HandoverScreen: FC<HandoverScreenProps> = ({
  passToLabel,
  teamName,
  explainerLine,
  note,
  tapLabel,
  onPass,
}) => (
  <Screen testID="handover" tone="honey">
    <Pressable
      className="flex-1 items-center justify-center gap-5"
      testID="handover.btn-reveal"
      onPress={onPass}
    >
      <Cat fill="butter" mood="covered" size={CAT_SIZE} />

      <View className="items-center gap-2">
        <Text className="font-body-extrabold text-body-lg text-ink">{passToLabel}</Text>
        <Text className="-rotate-2 text-center font-display text-display-lg text-ink">
          {teamName}
        </Text>
        {explainerLine !== null && (
          <Text className="font-body-bold text-base text-ink">{explainerLine}</Text>
        )}
      </View>

      {/* Тень — отдельным слоем, как в card.tsx: box-shadow NativeWind не переживает. */}
      <View className="relative w-full">
        <View className="pointer-events-none absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-card bg-ink" />
        <View className="rounded-card border-2 border-ink bg-butter px-4 py-3.5">
          <Text className="text-center font-body-bold text-body-md text-ink">{note}</Text>
        </View>
      </View>

      <View className="mt-5 rounded-full bg-ink px-6 py-3.5">
        <Text className="font-body-extrabold text-body-md text-butter">{tapLabel}</Text>
      </View>
    </Pressable>
  </Screen>
);
