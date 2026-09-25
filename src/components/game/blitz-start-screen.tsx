import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CloseButton } from '@/components/ui/close-button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';

type BlitzStartScreenProps = {
  /** «НАСТОЯЩИЙ ФИНАЛ» — ярлык над заголовком. */
  label: string;
  /** «Это был не финал!» (правила 1.28). */
  title: string;
  /** Что на кону: «Ничья…» или «Разрыв всего 3…», во второй серии — своё. */
  subtitle: string;
  /** Счёт партии: «Грозные Киты 11 : 8 Хитрые Совы». */
  score: string;
  /** «Ход «Грозные Киты» · объясняет Кит 2». */
  explainsLine: string;
  /** Кому отдать телефон и что делать остальным. */
  passNote: string;
  startLabel: string;
  quitLabel: string;
  onStart: () => void;
  onQuit: () => void;
};

/**
 * Блиц до «Начали» (§11, BLITZ-01): что на кону, чей ход и кто объясняет.
 * Слова на экране ещё нет, поэтому он же — заслонка между командами: телефон
 * передают, пока здесь только счёт (INV-06).
 */
export const BlitzStartScreen: FC<BlitzStartScreenProps> = ({
  label,
  title,
  subtitle,
  score,
  explainsLine,
  passNote,
  startLabel,
  quitLabel,
  onStart,
  onQuit,
}) => (
  <Screen testID="blitz">
    <View className="flex-1 gap-4">
      <ScreenHeader
        action={
          <CloseButton accessibilityLabel={quitLabel} testID="blitz.btn-quit" onPress={onQuit} />
        }
        label={label}
        title={title}
        titleTestID="blitz.title"
      />
      <Text className="font-body text-body-md text-cocoa" testID="blitz.subtitle">
        {subtitle}
      </Text>

      <View className="flex-1 justify-center gap-5">
        <Card testID="blitz.score" tilt="right" variant="accent">
          <Text className="text-center font-display text-display-sm text-ink">{score}</Text>
        </Card>
        <View className="gap-1.5">
          <Text
            className="text-center font-body-extrabold text-body-lg text-ink"
            testID="blitz.explains"
          >
            {explainsLine}
          </Text>
          <Text className="text-center font-body text-body-md text-cocoa">{passNote}</Text>
        </View>
      </View>

      <Button label={startLabel} testID="blitz.btn-start" onPress={onStart} />
    </View>
  </Screen>
);
