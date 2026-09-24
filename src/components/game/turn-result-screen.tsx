import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScoreRow } from '@/components/game/score-row';
import type { ScoreRowData } from '@/components/game/score-row';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { MascotCat } from '@/components/ui/mascot-cat';
import type { CatEmotion } from '@/components/ui/mascot-cat-shapes';
import { Screen } from '@/components/ui/screen';
import type { ScreenTone } from '@/components/ui/screen';

/**
 * Тон исхода (§8): подрыв и истёкшее время — опасность (томатный — цвет мин
 * и таймеров), угадали — успех. Тон один на весь экран: он красит подложку
 * и возглас разом, поэтому «зелёный экран с томатной надписью» не собрать
 * по недосмотру.
 */
export type TurnResultTone = 'danger' | 'success';

type TurnResultScreenProps = {
  tone: TurnResultTone;
  /** Своя картинка у каждого исхода: подорвавшийся кот, справившийся, опоздавший с будильником. */
  catEmotion: CatEmotion;
  /** «БАБАХ!» — крупный возглас исхода. */
  headline: string;
  /** Строка-приговор: кто и на чём подорвался или какое слово взяли. */
  verdict: string;
  rows: readonly ScoreRowData[];
  /** Правила 1.24: чип «исправлено» у возгласа; null — итог не правили. */
  correctedTag: string | null;
  /** Подпись ссылки исправления: «Судья ошибся? Исправить» / «Исправить ещё раз». */
  correctLabel: string;
  onCorrect: () => void;
  nextLabel: string;
  onNext: () => void;
};

/** Холст кота 2.0 — 80 в ширину против 64 у простого: ×1.25 держит голову прежней. */
const CAT_SIZE = 176;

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
 * кот и реквизит, а не оттенок. Исправленный итог (правила 1.24) рисуется
 * тоном **нового** исхода — меняются только цвета и данные, трансформации
 * те же, поэтому перекраска живого экрана безопасна.
 */
export const TurnResultScreen: FC<TurnResultScreenProps> = ({
  tone,
  catEmotion,
  headline,
  verdict,
  rows,
  correctedTag,
  correctLabel,
  onCorrect,
  nextLabel,
  onNext,
}) => (
  <Screen testID="result" tone={screenToneByTone[tone]}>
    <View className="flex-1 gap-4">
      <View className="items-center gap-2.5 pt-6">
        <MascotCat emotion={catEmotion} size={CAT_SIZE} />

        <View className="flex-row items-center gap-3">
          {/* Наклон постоянный, а тон с правилами 1.24 может смениться у живого
              экрана (исправление итога). Строка className с `-rotate-2`
              тогда тоже меняется, поэтому возглас пересоздаётся ключом по тону,
              а не перекрашивается на месте (CLAUDE.md, nativewind#1536). */}
          <Text
            className={`-rotate-2 font-display text-display-lg ${headlineColorByTone[tone]}`}
            key={tone}
            testID="result.headline"
          >
            {headline}
          </Text>

          {correctedTag !== null && (
            <Chip label={correctedTag} testID="result.corrected-tag" variant="dark" />
          )}
        </View>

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
              <ScoreRow {...row} />
            </View>
          ))}
        </View>
      </Card>

      {/* Тихая ссылка, а не кнопка: нужна редко и не должна спорить с «Дальше».
          Вертикальные поля добирают касание до 44. */}
      <Pressable
        accessibilityRole="button"
        className="items-center py-3"
        testID="result.btn-correct"
        onPress={onCorrect}
      >
        <Text className="font-body-bold text-body-md text-cocoa underline">{correctLabel}</Text>
      </Pressable>

      <View className="flex-1" />

      <Button label={nextLabel} testID="result.btn-next" onPress={onNext} />
    </View>
  </Screen>
);
