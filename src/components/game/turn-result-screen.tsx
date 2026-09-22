import type { FC } from 'react';
import { Text, View } from 'react-native';

import { AlarmClock } from '@/components/ui/alarm-clock';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Cat } from '@/components/ui/cat';
import type { CatMood } from '@/components/ui/cat';
import { Screen } from '@/components/ui/screen';
import type { ScreenTone } from '@/components/ui/screen';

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

/**
 * Тон исхода (§8): подрыв и истёкшее время — опасность (томатный — цвет мин
 * и таймеров), угадали — успех. Тон один на весь экран: он красит подложку
 * и возглас разом, поэтому «зелёный экран с томатной надписью» не собрать
 * по недосмотру.
 */
export type TurnResultTone = 'danger' | 'success';

/** Реквизит рядом с котом: то, что сделало исход, — звенящий будильник. */
export type TurnResultProp = 'alarm-clock';

type TurnResultScreenProps = {
  tone: TurnResultTone;
  /** Своя картинка у каждого исхода: ошарашенный кот, довольный, опоздавший. */
  catMood: CatMood;
  /** Реквизит рядом с котом; null — кот справляется сам. */
  prop: TurnResultProp | null;
  /** «БАБАХ!» — крупный возглас исхода. */
  headline: string;
  /** Строка-приговор: кто и на чём подорвался или какое слово взяли. */
  verdict: string;
  rows: readonly TurnResultRow[];
  nextLabel: string;
  onNext: () => void;
};

const CAT_SIZE = 140;
const PROP_SIZE = 64;

const screenToneByTone: Record<TurnResultTone, ScreenTone> = {
  danger: 'blast',
  success: 'leaf-bg',
};
// Только цвет: рантайм-классы NativeWind (наклон) у живого узла не меняем.
const headlineColorByTone: Record<TurnResultTone, string> = {
  danger: 'text-tomato-deep',
  success: 'text-leaf-deep',
};

/**
 * Итог хода (§6 экран 4): одна оболочка на все три исхода — кот, возглас,
 * приговор, карточка счёта и кнопка «дальше». Различаются только тон,
 * картинка и тексты, а это данные, а не второй экран.
 *
 * У исхода есть цвет, и он тот же, что у мин и таймеров: томатный — подрыв
 * и истёкшее время, зелёный — взятое слово. Два томатных исхода различает
 * кот и реквизит, а не оттенок.
 */
export const TurnResultScreen: FC<TurnResultScreenProps> = ({
  tone,
  catMood,
  prop,
  headline,
  verdict,
  rows,
  nextLabel,
  onNext,
}) => (
  <Screen testID="result" tone={screenToneByTone[tone]}>
    <View className="flex-1 gap-4">
      <View className="items-center gap-2.5 pt-6">
        <View>
          <Cat fill="butter" mood={catMood} size={CAT_SIZE} />
          {/* Реквизит висит сбоку от кота и в раскладке не участвует: кот
              остаётся по центру экрана, как у остальных исходов. */}
          {prop === 'alarm-clock' && (
            <View className="absolute -right-14 top-0" testID="result.prop-alarm">
              <AlarmClock size={PROP_SIZE} />
            </View>
          )}
        </View>

        {/* Наклон постоянный: класс трансформации у смонтированного узла
            менять нельзя, а этот возглас живёт до конца экрана. Цвет —
            другое дело, его NativeWind переключает безопасно. */}
        <Text
          className={`-rotate-2 font-display text-display-lg ${headlineColorByTone[tone]}`}
          testID="result.headline"
        >
          {headline}
        </Text>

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
