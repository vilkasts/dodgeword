import type { FC } from 'react';
import { Text, View } from 'react-native';

import { PeekCard } from '@/components/game/peek-card';
import { RevealGate } from '@/components/game/reveal-gate';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { CloseButton } from '@/components/ui/close-button';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SpeakerIcon } from '@/components/ui/speaker-icon';
import { TimerBar } from '@/components/ui/timer-bar';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';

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
  /** Подпись кнопки-динамика — своя для включения и для выключения. */
  musicLabel: string;
  /** Играет ли музыка прикрытия: от этого зависят значок и подсветка кнопки. */
  isMusicPlaying: boolean;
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
  /**
   * Подпись кнопки. Их три: рабочая и две объясняющие, почему кнопка не жмётся —
   * подпись и есть объяснение, отдельной строки под ней нет.
   */
  nextLabel: string;
  /** Кнопка недоступна: причина уже написана на ней самой. */
  isNextDisabled: boolean;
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
  /** Поле дописали и ушли: только теперь ему можно возразить. */
  onBlurField: (index: number) => void;
  /** Кнопка-динамик: включает следующую мелодию или глушит играющую. */
  onToggleMusic: () => void;
  onReveal: () => void;
  /** Первое касание карточки слова: до него минировать не на что смотреть. */
  onPeekWord: () => void;
  onNext: () => void;
  onQuit: () => void;
};

const MUSIC_ICON_SIZE = 22;

/**
 * Экран ловушек (§6 экран 1): телефон у ловушечной команды, слово скрыто
 * шторкой. Пустые поля допустимы — в ходу просто будет меньше ловушек
 * (TRAP-03), поэтому «Далее» активна всегда.
 *
 * Прокручивается **весь экран**, а не список полей. Закреплённые сверху слово
 * и таймер (пункт 6.4.5) на телефоне с открытой клавиатурой оставляли полям
 * щель в пару строк — букв было не разглядеть. Слово с 6.4.7 и так лежит под
 * плёнкой, так что сверяться с ним на виду не выходило.
 */
export const TrapSetupScreen: FC<TrapSetupScreenProps> = ({
  roundLabel,
  miningLabel,
  forLabel,
  quitLabel,
  musicLabel,
  isMusicPlaying,
  targetWord,
  hint,
  fields,
  fieldPlaceholder,
  counterLabel,
  emptyOkNote,
  maxLength,
  curseLabel,
  nextLabel,
  isNextDisabled,
  revealTitle,
  revealNote,
  revealButtonLabel,
  secretLabel,
  teaseText,
  isRevealed,
  timer,
  revealTimerNote,
  onChangeField,
  onBlurField,
  onPeekWord,
  onToggleMusic,
  onReveal,
  onNext,
  onQuit,
}) => {
  // Клавиатура поднимает прижатую к низу кнопку и отнимает высоту у полей —
  // на время набора кнопка уходит совсем, и ход нельзя начать случайным тыком.
  const isKeyboardVisible = useKeyboardVisible();

  return (
    <Screen isScrollable testID="trap-setup">
      <View className="flex-1 gap-3">
        <ScreenHeader
          action={
            <CloseButton
              accessibilityLabel={quitLabel}
              testID="trap-setup.btn-quit"
              onPress={onQuit}
            />
          }
          /* Кнопка появляется только вместе с полями: до раскрытия слова
             обсуждать нечего, а лишняя кнопка на пустом экране предлагает
             занятие вместо того, ради чего экран открыт. */
          aside={
            isRevealed ? (
              <IconButton
                accessibilityLabel={musicLabel}
                icon={<SpeakerIcon isPlaying={isMusicPlaying} size={MUSIC_ICON_SIZE} />}
                isActive={isMusicPlaying}
                testID="trap-setup.btn-music"
                onPress={onToggleMusic}
              />
            ) : null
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

              <View>
                {/* Та же карточка и та же плёнка, что были под шторкой: раскрытие
                    читается как наводка на резкость, а не как смена экрана, а
                    слово не лежит открытым весь ввод — минируют втроём. */}
                <View className="mb-8">
                  <PeekCard
                    secretLabel={secretLabel}
                    testID="trap-setup.word-card"
                    onFirstPeek={onPeekWord}
                  >
                    <Text
                      className="w-9/10 self-center text-center font-display text-display-lg text-ink"
                      numberOfLines={1}
                      testID="trap-setup.word"
                    >
                      {targetWord}
                    </Text>
                  </PeekCard>
                </View>
                <Text className="font-body text-body-md text-cocoa">{hint}</Text>
              </View>

              <View className="flex-row justify-end">
                <Text
                  className="font-body-extrabold text-body-sm text-ink"
                  testID="trap-setup.counter"
                >
                  {counterLabel}
                </Text>
              </View>

              <View className="gap-2">
                {fields.map((field, index) => (
                  <Input
                    errorText={field.errorText ?? undefined}
                    key={index}
                    maxLength={maxLength}
                    placeholder={fieldPlaceholder}
                    prefix={String(index + 1)}
                    testID={`trap-setup.input-${index + 1}`}
                    value={field.value}
                    onBlur={() => onBlurField(index)}
                    onChangeText={(value) => onChangeField(index, value)}
                  />
                ))}

                {/* Сразу за последним полем, а не у нижней кромки экрана: над
                    списком строка читалась как условие перед вводом, у кромки —
                    как сноска ко всему экрану. mt-2 к gap-2 даёт ровно 16. */}
                <Text className="mt-2 font-body text-body-sm text-cocoa">{emptyOkNote}</Text>
              </View>

              {/* Распорка: на коротком списке кнопка прижата к низу экрана, на
                  длинном — едет следом за полями внутри общей прокрутки. */}
              <View className="flex-1" />

              {!isKeyboardVisible && (
                <Button
                  isDisabled={isNextDisabled}
                  label={nextLabel}
                  testID="trap-setup.btn-next"
                  onPress={onNext}
                />
              )}
            </View>
          )}
        </RevealGate>
      </View>
    </Screen>
  );
};
