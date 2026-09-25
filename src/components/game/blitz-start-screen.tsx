import type { FC } from 'react';
import { Text, View } from 'react-native';

import { RoundRules } from '@/components/game/round-rules';
import type { RoundRule } from '@/components/game/round-rules';
import { VersusScoreCard } from '@/components/game/versus-score-card';
import { Button } from '@/components/ui/button';
import { CloseButton } from '@/components/ui/close-button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';

type BlitzStartScreenProps = {
  /** «ПОСЛЕДНИЙ ШАНС» — ярлык над заголовком. */
  label: string;
  /** «Ещё не всё потеряно!» (правила 1.34). */
  title: string;
  /** Что на кону: кто впереди и кто может отыграться, ничья, вторая серия. */
  subtitle: string;
  /** Счёт партии — та же карточка, что на входе в финал. */
  score: { firstName: string; secondName: string; value: string };
  /** Большая наклонная «Блиц?» — как «Бабах!» на итоге хода. */
  headline: string;
  rules: readonly RoundRule[];
  /** «Ход команды «Грозные Киты» · объясняет Кит 2». */
  explainsLine: string;
  /** Кому отдать телефон и что делать остальным. */
  passNote: string;
  /** null — кнопки нет: серия уже началась (правила 1.34, BLITZ-09). */
  skipLabel: string | null;
  startLabel: string;
  quitLabel: string;
  onSkip: () => void;
  onStart: () => void;
  onQuit: () => void;
};

/**
 * Блиц до «Начали» (§11, правила 1.34, BLITZ-01/09): что на кону, счёт,
 * правила блица и чей ход. Слова на экране ещё нет, поэтому он же — заслонка
 * между командами: телефон передают, пока здесь только счёт (INV-06).
 */
export const BlitzStartScreen: FC<BlitzStartScreenProps> = ({
  label,
  title,
  subtitle,
  score,
  headline,
  rules,
  explainsLine,
  passNote,
  skipLabel,
  startLabel,
  quitLabel,
  onSkip,
  onStart,
  onQuit,
}) => (
  <Screen isScrollable testID="blitz">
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

      <VersusScoreCard
        firstName={score.firstName}
        secondName={score.secondName}
        testID="blitz.score"
        value={score.value}
      />

      {/* Наклон постоянный: класс у живого узла не меняется (CLAUDE.md). */}
      <Text
        className="-rotate-2 text-center font-display text-display-lg text-tomato-deep"
        testID="blitz.headline"
      >
        {headline}
      </Text>

      <RoundRules rules={rules} testID="blitz.rules" />

      <View className="gap-1.5">
        <Text
          className="text-center font-body-extrabold text-body-lg text-ink"
          testID="blitz.explains"
        >
          {explainsLine}
        </Text>
        <Text className="text-center font-body text-body-md text-cocoa">{passNote}</Text>
      </View>

      {/* Распорка: на коротком экране кнопки у нижнего края, на длинном — следом. */}
      <View className="flex-1" />

      <View className="gap-3">
        {skipLabel !== null && (
          <Button
            label={skipLabel}
            testID="blitz.btn-skip-blitz"
            variant="secondary"
            onPress={onSkip}
          />
        )}
        <Button label={startLabel} testID="blitz.btn-start" onPress={onStart} />
      </View>
    </View>
  </Screen>
);
