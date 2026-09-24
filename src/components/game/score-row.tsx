import type { FC } from 'react';
import { Text, View } from 'react-native';

/** Строка счёта одной команды: кто, что с ней случилось и сколько теперь. */
export type ScoreRowData = {
  teamName: string;
  /** Короткая подпись под названием: «слово не засчитано, увы»; в превью её нет. */
  note?: string;
  /** Изменение баланса за ход — уже посчитанное правилами (§8). */
  delta: number;
  /** «±0» / «+1» — готовая подпись: знак и ноль зависят от языка. */
  deltaLabel: string;
  /** Баланс после хода — тем же расчётом, что применит «Дальше». */
  balance: number;
  testID: string;
};

/**
 * Строка счёта итогов (§6 экран 4). Одна на карточку счёта и на превью окна
 * исправления (правила 1.24): «станет» обязано выглядеть так же, как «есть».
 * Ноль — текстом, ненулевое — чипом: плюс зелёным, минус томатным.
 */
export const ScoreRow: FC<ScoreRowData> = ({
  teamName,
  note,
  delta,
  deltaLabel,
  balance,
  testID,
}) => (
  <View className="flex-row items-center justify-between gap-3" testID={testID}>
    <View className="flex-1 gap-0.5">
      <Text className="font-body-extrabold text-body-lg text-ink">{teamName}</Text>
      {note !== undefined && <Text className="font-body text-body-sm text-cocoa">{note}</Text>}
    </View>

    <View className="flex-row items-center gap-2.5">
      {delta === 0 ? (
        <Text className="font-body-extrabold text-body-md text-cocoa">{deltaLabel}</Text>
      ) : (
        <View
          className={`rounded-full border-1.5 border-ink px-3 py-0.5 ${
            delta > 0 ? 'bg-leaf-bg' : 'bg-blast'
          }`}
        >
          <Text
            className={`font-body-extrabold text-body-md ${
              delta > 0 ? 'text-leaf-deep' : 'text-tomato-deep'
            }`}
          >
            {deltaLabel}
          </Text>
        </View>
      )}

      <Text className="font-display text-display-sm text-ink" testID={`${testID}-balance`}>
        {balance}
      </Text>
    </View>
  </View>
);
