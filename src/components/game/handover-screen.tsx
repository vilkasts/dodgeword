import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { MascotCat } from '@/components/ui/mascot-cat';
import { Screen } from '@/components/ui/screen';

type HandoverScreenProps = {
  /** «Передай телефон команде» — адресат идёт следующей строкой (§4, именительный падеж). */
  passToLabel: string;
  teamName: string;
  /** «Объясняет Кит 1»; null на заслонке перед судьёй — там адресат вся команда. */
  explainerLine: string | null;
  /** Кому отвернуться; стоит под адресатом, а не в рамке: это про сейчас, не про дальше. */
  note: string;
  /** Предупреждение в рамке про 10 секунд; null — перед судьёй его нет. */
  warning: string | null;
  buttonLabel: string;
  onPass: () => void;
};

/** Холст кота 2.0 — 80 в ширину против 64 у простого: ×1.25 держит голову прежней. */
const CAT_SIZE = 162;

/**
 * Заслонка передачи телефона (§6, HAND-01/02). Экран целиком медовый и не
 * несёт **никакой** игровой информации, кроме адресата: INV-06 запрещает даже
 * счёт — телефон в этот момент видят обе команды.
 *
 * Дальше ведёт кнопка внизу, как на всех экранах игры. Касание по всему экрану
 * здесь было и удобнее, и хуже: палец, передающий телефон, легко задевал стекло
 * и проскакивал заслонку до того, как её прочитали.
 *
 * В рамке — единственное, что стоит знать заранее: на следующем экране слово
 * открывается под таймер. Предупредить об этом на экране, где никто никуда не
 * спешит, дешевле, чем показывать тающую полосу тому, кто не ожидал отсчёта.
 */
export const HandoverScreen: FC<HandoverScreenProps> = ({
  passToLabel,
  teamName,
  explainerLine,
  note,
  warning,
  buttonLabel,
  onPass,
}) => (
  <Screen testID="handover" tone="honey">
    <View className="flex-1 gap-5">
      <View className="flex-1 items-center justify-center gap-5">
        <MascotCat emotion="blindfolded" size={CAT_SIZE} />

        <View className="items-center gap-2">
          <Text className="font-body-extrabold text-body-lg text-ink">{passToLabel}</Text>
          <Text className="-rotate-2 text-center font-display text-display-lg text-ink">
            {teamName}
          </Text>
          {explainerLine !== null && (
            <Text className="font-body-bold text-base text-ink">{explainerLine}</Text>
          )}
          <Text className="text-center font-body text-body-md text-ink">{note}</Text>
        </View>

        {warning !== null && (
          // Тень — отдельным слоем, как в card.tsx: box-shadow NativeWind не переживает.
          <View className="relative w-full">
            <View className="pointer-events-none absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-card bg-ink" />
            <View className="rounded-card border-2 border-ink bg-butter px-4 py-3.5">
              <Text
                className="text-center font-body-bold text-body-md text-ink"
                testID="handover.warning"
              >
                {warning}
              </Text>
            </View>
          </View>
        )}
      </View>

      <Button
        label={buttonLabel}
        testID="handover.btn-reveal"
        variant="secondary"
        onPress={onPass}
      />
    </View>
  </Screen>
);
