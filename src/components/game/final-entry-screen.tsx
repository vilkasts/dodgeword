import type { FC, ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CloseButton } from '@/components/ui/close-button';
import { MascotCat } from '@/components/ui/mascot-cat';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';

/**
 * Строка правил раунда: метка слева и сама мысль. Метка — узел, а не строка:
 * у «без жестов» это значок «Рук за спиной», у числа мин — мина, у цен — «×2».
 */
export type FinalRule = { key: string; mark: ReactNode; text: string };

/** Кнопка выбора порядка: кто объясняет первым. */
export type FinalPick = { testID: string; label: string; onPress: () => void };

type FinalEntryScreenProps = {
  /** «РАУНД 5». */
  roundLabel: string;
  title: string;
  quitLabel: string;
  /** «Грозные Киты 9 : 6 Хитрые Совы» — полные названия (DESIGN.md). */
  score: string;
  rules: readonly FinalRule[];
  /** Ярлык над подвохом: «ПОДВОХ ФИНАЛА». */
  twistLabel: string;
  twistName: string;
  twistDescription: string;
  /** Кто выбирает и почему: «Отстают „Хитрые Совы“ — им и решать…». */
  chooserLine: string;
  picks: readonly FinalPick[];
  onQuit: () => void;
};

/** Холст кота 2.0 — 80 в ширину против 64 у простого: ×1.25 держит голову прежней. */
const CAT_SIZE = 120;

/**
 * Вход в финал (§10 п.1, правила 1.30, FINAL-01/08): счёт, правила раунда и
 * вытянутый подвох — на одном экране с выбором порядка. Отстающие решают, кто
 * объясняет первым, уже зная подвох; баннера «Новое в этом раунде» следом нет.
 */
export const FinalEntryScreen: FC<FinalEntryScreenProps> = ({
  roundLabel,
  title,
  quitLabel,
  score,
  rules,
  twistLabel,
  twistName,
  twistDescription,
  chooserLine,
  picks,
  onQuit,
}) => (
  <Screen isScrollable testID="final">
    <View className="flex-1 gap-4">
      <ScreenHeader
        action={
          <CloseButton accessibilityLabel={quitLabel} testID="final.btn-quit" onPress={onQuit} />
        }
        label={roundLabel}
        title={title}
        titleTestID="final.title"
      />

      {/* Кот думает вместе с отстающими: им решать (DESIGN.md, «thinking»). */}
      <View className="items-center">
        <MascotCat emotion="thinking" size={CAT_SIZE} />
      </View>

      <Card testID="final.score" tilt="right" variant="accent">
        <Text className="text-center font-display text-display-sm text-ink">{score}</Text>
      </Card>

      <View className="gap-2">
        {rules.map((rule) => (
          <View
            className="flex-row items-center gap-3 rounded-btn-sm border-2 border-ink bg-card px-3.5 py-2.5"
            key={rule.key}
          >
            <View className="w-8 items-center">{rule.mark}</View>
            <Text className="flex-1 font-body-bold text-body-md text-ink">{rule.text}</Text>
          </View>
        ))}

        {/* Подвох — на подложке опасности: он и есть самое злое в раунде. */}
        <View
          className="gap-1 rounded-btn-sm border-2 border-ink bg-blast px-3.5 py-3"
          testID="final.twist"
        >
          <Text className="font-body-extrabold text-label text-tomato-deep">{twistLabel}</Text>
          <Text className="font-display text-display-sm text-ink">{twistName}</Text>
          <Text className="font-body text-body-md text-ink">{twistDescription}</Text>
        </View>
      </View>

      <Text className="text-center font-body text-body-md text-ink">{chooserLine}</Text>

      {/* Распорка: на коротком экране кнопки у нижнего края, на длинном — следом. */}
      <View className="flex-1" />

      <View className="gap-2.5">
        {picks.map((pick) => (
          <Button
            key={pick.testID}
            label={pick.label}
            testID={pick.testID}
            variant="secondary"
            onPress={pick.onPress}
          />
        ))}
      </View>
    </View>
  </Screen>
);
