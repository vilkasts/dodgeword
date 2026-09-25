import type { FC } from 'react';
import { Text, View } from 'react-native';

import { SecretWord } from '@/components/game/secret-word';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CloseButton } from '@/components/ui/close-button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { TimerBar } from '@/components/ui/timer-bar';

/** Ход кончился: почему и сколько набрали. null — ход идёт. */
export type BlitzTurnOver = { title: string; score: string; nextLabel: string };

type BlitzTurnScreenProps = {
  /** «ПОСЛЕДНИЙ ШАНС» (правила 1.34). */
  label: string;
  /** «Объясняет Кит 2» — заголовок хода. */
  title: string;
  quitLabel: string;
  timer: { remainingSec: number; totalSec: number };
  /** «слово 6 из 10». */
  counter: string;
  /** Ярлык над словом: «ОБЪЯСНЯЙ!». */
  wordLabel: string;
  /** Слово на экране; null — ход кончился. */
  word: string | null;
  /** «Угадано: 4» — счёт этого хода. */
  turnScore: string;
  guessedLabel: string;
  skipLabel: string;
  over: BlitzTurnOver | null;
  onGuessed: () => void;
  onSkip: () => void;
  onNext: () => void;
  onQuit: () => void;
};

/**
 * Ход блица (§11, BLITZ-02…04): слова по одному, «Угадали» и «Пропустить»,
 * таймер 60 с, не больше 10 слов. Кончился — итог хода и «Дальше»: следующую
 * команду, серию или итог партии решает store.
 */
export const BlitzTurnScreen: FC<BlitzTurnScreenProps> = ({
  label,
  title,
  quitLabel,
  timer,
  counter,
  wordLabel,
  word,
  turnScore,
  guessedLabel,
  skipLabel,
  over,
  onGuessed,
  onSkip,
  onNext,
  onQuit,
}) => (
  <Screen testID="blitz-turn">
    <View className="flex-1 gap-4">
      <ScreenHeader
        action={
          <CloseButton accessibilityLabel={quitLabel} testID="blitz.btn-quit" onPress={onQuit} />
        }
        label={label}
        title={title}
        titleTestID="blitz.turn-title"
      />
      <TimerBar remainingSec={timer.remainingSec} testID="blitz.timer" totalSec={timer.totalSec} />

      {over === null ? (
        <View className="flex-1 justify-center gap-4">
          <Text
            className="text-center font-body-extrabold text-body-sm text-cocoa"
            testID="blitz.counter"
          >
            {counter}
          </Text>
          <Card testID="blitz.word-card" tilt="left">
            <View className="items-center gap-1">
              <Text className="font-body-extrabold text-label text-cocoa">{wordLabel}</Text>
              {word !== null && <SecretWord testID="blitz.word" word={word} />}
            </View>
          </Card>
          <Text className="text-center font-body-bold text-body-md text-ink" testID="blitz.score">
            {turnScore}
          </Text>
        </View>
      ) : (
        <View className="flex-1 justify-center gap-3" testID="blitz.over">
          <Text className="text-center font-display text-display-md text-ink">{over.title}</Text>
          <Text
            className="text-center font-body-extrabold text-body-lg text-ink"
            testID="blitz.score"
          >
            {over.score}
          </Text>
        </View>
      )}

      {/* Кнопки хода — рядом и одной высоты: жмут вслепую, глядя на объясняющего. */}
      {over === null ? (
        <View className="gap-3">
          <Button
            label={guessedLabel}
            testID="blitz.btn-guessed"
            variant="success"
            onPress={onGuessed}
          />
          <Button label={skipLabel} testID="blitz.btn-skip" variant="secondary" onPress={onSkip} />
        </View>
      ) : (
        <Button label={over.nextLabel} testID="blitz.btn-next" onPress={onNext} />
      )}
    </View>
  </Screen>
);
