import type { FC } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { RevealGate } from '@/components/game/reveal-gate';
import { SecretCard } from '@/components/game/secret-card';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { CloseButton } from '@/components/ui/close-button';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { TimerBar } from '@/components/ui/timer-bar';

/** Поле ловушки: сырое значение и короткая причина отказа, если она есть (§6). */
export type BombWordField = {
  value: string;
  errorText: string | null;
};

type TrapSetupScreenProps = {
  /** Ярлык-капс шапки: «РАУНД 1» — на месте «ШАГ 2 ИЗ 3» экранов подготовки. */
  roundLabel: string;
  /** Заголовок шапки: «Минируют Ленивые Коты» — команда, у которой телефон (§4). */
  miningLabel: string;
  /** Подпись под заголовком: «слово для команды „Пьяные Осьминоги“» (§4). */
  forLabel: string;
  /** Подпись крестика: в ходу возвращаться некуда, выход один — из партии. */
  quitLabel: string;
  /** «СЛОВО» — ярлык над загаданным словом. */
  wordLabel: string;
  targetWord: string;
  hint: string;
  fields: readonly BombWordField[];
  fieldPlaceholder: string;
  /** «мины: 2 из 5» — сколько ловушек принято (TRAP-03: меньше нормы допустимо). */
  counterLabel: string;
  emptyOkNote: string;
  maxLength: number;
  /** «Пакость куплена: Три попытки» — null, если в магазине ничего не взяли. */
  curseLabel: string | null;
  nextLabel: string;
  /** Тексты шторки (§6, TRAP-08); заголовок null — его роль играет шапка экрана. */
  revealTitle: string | null;
  revealNote: string;
  revealButtonLabel: string;
  secretLabel: string;
  /** Фраза-проверка под размытием: «Так, а ты точно из команды „…“?». */
  teaseText: string;
  isRevealed: boolean;
  /** §3.1: таймер ловушек есть только в HARDCORE; null — его в этом режиме нет. */
  timer: { remainingSec: number; totalSec: number } | null;
  /** Предупреждение про 45 секунд под шторкой; null — в режиме таймера нет. */
  revealTimerNote: string | null;
  onChangeField: (index: number, value: string) => void;
  onReveal: () => void;
  onNext: () => void;
  onQuit: () => void;
};

/**
 * Экран ловушек (§6 экран 1): телефон у ловушечной команды, слово скрыто
 * шторкой. Пустые поля допустимы — в ходу просто будет меньше ловушек
 * (TRAP-03), поэтому «Далее» активна всегда.
 *
 * Прокручиваются **только поля**: слово и таймер закреплены сверху. С ними
 * сверяются, чтобы не вписать само слово, а при вводе в нижние поля они
 * уезжали за край экрана.
 */
export const TrapSetupScreen: FC<TrapSetupScreenProps> = ({
  roundLabel,
  miningLabel,
  forLabel,
  quitLabel,
  wordLabel,
  targetWord,
  hint,
  fields,
  fieldPlaceholder,
  counterLabel,
  emptyOkNote,
  maxLength,
  curseLabel,
  nextLabel,
  revealTitle,
  revealNote,
  revealButtonLabel,
  secretLabel,
  teaseText,
  isRevealed,
  timer,
  revealTimerNote,
  onChangeField,
  onReveal,
  onNext,
  onQuit,
}) => (
  <Screen testID="trap-setup">
    <View className="flex-1 gap-3">
      <ScreenHeader
        action={
          <CloseButton
            accessibilityLabel={quitLabel}
            testID="trap-setup.btn-quit"
            onPress={onQuit}
          />
        }
        label={roundLabel}
        subtitle={forLabel}
        title={miningLabel}
        titleTestID="trap-setup.title"
      />

      <RevealGate
        buttonLabel={revealButtonLabel}
        isRevealed={isRevealed}
        note={revealNote}
        secretLabel={secretLabel}
        teaseText={teaseText}
        testID="trap-setup.reveal"
        timerNote={revealTimerNote}
        title={revealTitle}
        onReveal={onReveal}
      >
        {() => (
          <View className="flex-1 gap-3">
            {timer !== null && (
              <TimerBar
                remainingSec={timer.remainingSec}
                testID="trap-setup.timer"
                totalSec={timer.totalSec}
              />
            )}

            {/* Пакость — контекст для выбора ловушек, поэтому над ними, а не под. */}
            {curseLabel !== null && (
              <View className="flex-row">
                <Chip label={curseLabel} testID="trap-setup.curse-chip" variant="dark" />
              </View>
            )}

            <View className="gap-1.5">
              <Text className="font-body-extrabold text-label uppercase text-cocoa">
                {wordLabel}
              </Text>
              {/* Та же карточка, что была под шторкой: раскрытие читается как
                  наводка на резкость, а не как смена экрана. */}
              <SecretCard>
                <Text className="font-display text-display-lg text-ink" testID="trap-setup.word">
                  {targetWord}
                </Text>
              </SecretCard>
              <Text className="font-body text-body-md text-cocoa">{hint}</Text>
            </View>

            <View className="flex-row items-baseline justify-between gap-3">
              <Text className="flex-1 font-body text-body-sm text-cocoa">{emptyOkNote}</Text>
              <Text
                className="font-body-extrabold text-body-sm text-ink"
                testID="trap-setup.counter"
              >
                {counterLabel}
              </Text>
            </View>

            <ScrollView
              className="flex-1"
              contentContainerClassName="gap-2 pb-2"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {fields.map((field, index) => (
                <Input
                  errorText={field.errorText ?? undefined}
                  key={index}
                  maxLength={maxLength}
                  placeholder={fieldPlaceholder}
                  prefix={String(index + 1)}
                  testID={`trap-setup.input-${index + 1}`}
                  value={field.value}
                  onChangeText={(value) => onChangeField(index, value)}
                />
              ))}
            </ScrollView>

            <Button label={nextLabel} testID="trap-setup.btn-next" onPress={onNext} />
          </View>
        )}
      </RevealGate>
    </View>
  </Screen>
);
