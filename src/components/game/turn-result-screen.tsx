import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Cat } from '@/components/ui/cat';
import { Screen } from '@/components/ui/screen';

/** Строка счёта одной команды: кто, что с ней случилось и сколько теперь. */
export type TurnResultRow = {
  teamName: string;
  /** Короткая подпись под названием: «слово не засчитано, увы». */
  note: string;
  /** Изменение баланса за ход — уже посчитанное правилами (§8). */
  delta: number;
  /** «±0» / «+1» — готовая подпись: знак и ноль зависят от языка. */
  deltaLabel: string;
  balance: number;
  testID: string;
};

type TurnResultScreenProps = {
  /** «БАБАХ!» — крупный возглас исхода. */
  headline: string;
  /** Строка-приговор: кто и на чём подорвался. */
  verdict: string;
  rows: readonly TurnResultRow[];
  nextLabel: string;
  onNext: () => void;
};

const CAT_SIZE = 140;

/**
 * Итог хода — подрыв (§6 экран 4, SCORE-03).
 *
 * Экран целиком на подложке опасности: у исхода есть цвет, и он тот же, что у
 * мин и таймеров. Оболочка — кот, возглас, приговор, карточка счёта и кнопка
 * «дальше» — общая на все три исхода; меняются тон, картинка и тексты
 * (пункты плана 6.7.2 и 6.7.3).
 */
export const TurnResultScreen: FC<TurnResultScreenProps> = ({
  headline,
  verdict,
  rows,
  nextLabel,
  onNext,
}) => (
  <Screen testID="result" tone="blast">
    <View className="flex-1 gap-4">
      <View className="items-center gap-2.5 pt-6">
        <Cat fill="butter" mood="scared" size={CAT_SIZE} />

        {/* Наклон постоянный: класс трансформации у смонтированного узла
            менять нельзя, а этот возглас живёт до конца экрана. */}
        <Text className="-rotate-2 font-display text-display-lg text-tomato-deep">{headline}</Text>

        <Card testID="result.verdict-card">
          <Text
            className="text-center font-body-extrabold text-body-md text-ink"
            testID="result.verdict"
          >
            {verdict}
          </Text>
        </Card>
      </View>

      <Card testID="result.score-card">
        <View className="gap-3.5">
          {rows.map((row, index) => (
            <View className="gap-3.5" key={row.testID}>
              {/* Разделитель между строками — персиковый волосок, как в макете. */}
              {index > 0 && <View className="h-0.5 bg-peach" />}

              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 gap-0.5">
                  <Text className="font-body-extrabold text-body-lg text-ink">{row.teamName}</Text>
                  <Text className="font-body text-body-sm text-cocoa">{row.note}</Text>
                </View>

                <View className="flex-row items-center gap-2.5">
                  {row.delta === 0 ? (
                    <Text className="font-body-extrabold text-body-md text-cocoa">
                      {row.deltaLabel}
                    </Text>
                  ) : (
                    <View
                      className={`rounded-full border-1.5 border-ink px-3 py-0.5 ${
                        row.delta > 0 ? 'bg-leaf-bg' : 'bg-blast'
                      }`}
                    >
                      <Text
                        className={`font-body-extrabold text-body-md ${
                          row.delta > 0 ? 'text-leaf-deep' : 'text-tomato-deep'
                        }`}
                      >
                        {row.deltaLabel}
                      </Text>
                    </View>
                  )}

                  <Text
                    className="font-display text-display-sm text-ink"
                    testID={`${row.testID}-balance`}
                  >
                    {row.balance}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </Card>

      <View className="flex-1" />

      <Button label={nextLabel} testID="result.btn-next" onPress={onNext} />
    </View>
  </Screen>
);
