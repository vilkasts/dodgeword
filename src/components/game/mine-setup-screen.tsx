import type { FC } from 'react';
import { Text, View } from 'react-native';

import { PeekCard } from '@/components/game/peek-card';
import { RevealGate } from '@/components/game/reveal-gate';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { CloseButton } from '@/components/ui/close-button';
import { DragHandleIcon } from '@/components/ui/drag-handle-icon';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { MineIcon } from '@/components/ui/mine-icon';
import { ReorderableList } from '@/components/ui/reorderable-list';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SpeakerIcon } from '@/components/ui/speaker-icon';
import { SVG_COLORS } from '@/components/ui/svg-colors';
import { TimerBar } from '@/components/ui/timer-bar';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';

/** Поле мины: сырое значение и короткая причина отказа, если она есть (§6). */
export type BombWordField = {
  /** Постоянный ключ поля: переставляют поля, а не места (правила 1.22). */
  key: number;
  value: string;
  errorText: string | null;
  /** Слово принято правилами (§6) — поле показывает «Взведена!» со значком мины. */
  isArmed: boolean;
};

type MineSetupScreenProps = {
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
  /** «Взведена!» — надпись справа у принятого поля в покое. */
  armedLabel: string;
  /** «мины: 2 из 5» — сколько мин принято (MINE-03: меньше нормы допустимо). */
  counterLabel: string;
  emptyOkNote: string;
  maxLength: number;
  /** «Пакость куплена: По одному слову» — null, если в магазине ничего не взяли. */
  prankLabel: string | null;
  /**
   * Подпись кнопки. Их три: рабочая и две объясняющие, почему кнопка не жмётся —
   * подпись и есть объяснение, отдельной строки под ней нет.
   */
  nextLabel: string;
  /** Кнопка недоступна: причина уже написана на ней самой. */
  isNextDisabled: boolean;
  /** Тексты шторки (§6, MINE-08); заголовок null — его роль играет шапка экрана. */
  revealTitle: string | null;
  revealNote: string;
  revealButtonLabel: string;
  secretLabel: string;
  /** Фраза-проверка под размытием: «Так, а ты точно из команды „…“?». */
  teaseText: string;
  isRevealed: boolean;
  /** §3.1: таймер мин есть только в HARDCORE; null — его в этом режиме нет. */
  timer: { remainingSec: number; totalSec: number } | null;
  /** Предупреждение про 45 секунд под шторкой; null — в режиме таймера нет. */
  revealTimerNote: string | null;
  onChangeField: (index: number, value: string) => void;
  /** Поле дописали и ушли: только теперь ему можно возразить. */
  onBlurField: (index: number) => void;
  /** Поле в режиме ввода; null — все строки в покое и тянутся (правила 1.22). */
  editingIndex: number | null;
  /** Касание строки в покое: экран включает ввод в этом поле. */
  onStartEditField: (index: number) => void;
  /** Правила 1.22, MINE-10: поле с позиции `from` встаёт на `to`, номера пересчитываются. */
  onMoveField: (from: number, to: number) => void;
  /** Кнопка-динамик: включает следующую мелодию или глушит играющую. */
  onToggleMusic: () => void;
  onReveal: () => void;
  /** Первое касание карточки слова: до него минировать не на что смотреть. */
  onPeekWord: () => void;
  onNext: () => void;
  onQuit: () => void;
};

const MUSIC_ICON_SIZE = 22;
const ARMED_ICON_SIZE = 16;

/**
 * Экран мин (§6 экран 1): телефон у минирующей команды, слово скрыто
 * шторкой. Пустые поля допустимы — в ходу просто будет меньше мин
 * (MINE-03), поэтому «Далее» активна всегда.
 *
 * Прокручивается **весь экран**, а не список полей. Закреплённые сверху слово
 * и таймер (пункт 6.4.5) на телефоне с открытой клавиатурой оставляли полям
 * щель в пару строк — букв было не разглядеть. Слово с 6.4.7 и так лежит под
 * плёнкой, так что сверяться с ним на виду не выходило.
 */
export const MineSetupScreen: FC<MineSetupScreenProps> = ({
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
  armedLabel,
  counterLabel,
  emptyOkNote,
  maxLength,
  prankLabel,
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
  editingIndex,
  onStartEditField,
  onMoveField,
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
    <Screen isScrollable testID="mine-setup">
      <View className="flex-1 gap-3">
        <ScreenHeader
          action={
            <CloseButton
              accessibilityLabel={quitLabel}
              testID="mine-setup.btn-quit"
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
                testID="mine-setup.btn-music"
                onPress={onToggleMusic}
              />
            ) : null
          }
          label={roundLabel}
          subtitle={forLabel}
          title={miningLabel}
          titleTestID="mine-setup.title"
        />

        <RevealGate
          buttonLabel={revealButtonLabel}
          isRevealed={isRevealed}
          note={revealNote}
          secretLabel={secretLabel}
          teaseText={teaseText}
          testID="mine-setup.reveal"
          timerNote={revealTimerNote}
          title={revealTitle}
          onReveal={onReveal}
        >
          {() => (
            <View className="flex-1 gap-3">
              {timer !== null && (
                <TimerBar
                  remainingSec={timer.remainingSec}
                  testID="mine-setup.timer"
                  totalSec={timer.totalSec}
                />
              )}

              {/* Пакость — контекст для выбора мин, поэтому над ними, а не под. */}
              {prankLabel !== null && (
                <View className="flex-row">
                  <Chip label={prankLabel} testID="mine-setup.prank-chip" variant="dark" />
                </View>
              )}

              <View>
                {/* Та же карточка и та же плёнка, что были под шторкой: раскрытие
                    читается как наводка на резкость, а не как смена экрана, а
                    слово не лежит открытым весь ввод — минируют втроём. */}
                <View className="mb-8">
                  <PeekCard
                    secretLabel={secretLabel}
                    testID="mine-setup.word-card"
                    onFirstPeek={onPeekWord}
                  >
                    <Text
                      className="w-9/10 self-center text-center font-display text-display-lg text-ink"
                      numberOfLines={1}
                      testID="mine-setup.word"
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
                  testID="mine-setup.counter"
                >
                  {counterLabel}
                </Text>
              </View>

              <View className="gap-2">
                {/* Долгое нажатие на слово тянет строку (правила 1.22), «≡» перед
                    номером — подсказка. Как имя игрока (player-card): в покое
                    строка — текст, поле ввода появляется по касанию, и на это
                    время перетаскивание выключено. */}
                <ReorderableList
                  gap="tight"
                  isDragEnabled={editingIndex === null}
                  items={fields}
                  keyOf={(field) => field.key}
                  renderItem={(field, index) => (
                    <Input
                      errorText={field.errorText ?? undefined}
                      isEditing={editingIndex === index}
                      leading={
                        <View testID={`mine-setup.handle-${index + 1}`}>
                          <DragHandleIcon />
                        </View>
                      }
                      maxLength={maxLength}
                      placeholder={fieldPlaceholder}
                      prefix={String(index + 1)}
                      testID={`mine-setup.input-${index + 1}`}
                      // Хвалить недописанное так же рано, как ругать: пока поле в
                      // режиме ввода, справа пусто — отметка появляется в покое.
                      trailing={
                        field.isArmed && editingIndex !== index ? (
                          <View
                            className="flex-row items-center gap-1"
                            testID={`mine-setup.input-${index + 1}-armed`}
                          >
                            <MineIcon
                              fill={SVG_COLORS.blast}
                              size={ARMED_ICON_SIZE}
                              stroke={SVG_COLORS.ink}
                            />
                            <Text className="font-body-extrabold text-body-sm text-leaf-deep">
                              {armedLabel}
                            </Text>
                          </View>
                        ) : undefined
                      }
                      value={field.value}
                      onBlur={() => onBlurField(index)}
                      onChangeText={(value) => onChangeField(index, value)}
                      onStartEdit={() => onStartEditField(index)}
                    />
                  )}
                  testID="mine-setup.fields"
                  onMove={onMoveField}
                />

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
                  testID="mine-setup.btn-next"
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
