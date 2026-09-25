import type { FC } from 'react';
import { Text, View } from 'react-native';

import { MineSetupGate } from '@/components/game/mine-setup-gate';
import type { MineSetupGateTexts } from '@/components/game/mine-setup-gate';
import { PeekCard } from '@/components/game/peek-card';
import { SecretWord } from '@/components/game/secret-word';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { CloseButton } from '@/components/ui/close-button';
import { DragHandleIcon } from '@/components/ui/drag-handle-icon';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import { MascotCat } from '@/components/ui/mascot-cat';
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
  /** «Финал: без жестов · Мин +2» — правила финального хода; null — не финал. */
  finalChip: string | null;
  /**
   * Подпись кнопки. Их две: рабочая и «мина с дефектом» — подпись и есть
   * объяснение, отдельной строки под ней нет. «Не взглянули на слово» ушла в
   * правилах 1.29: до раскрытия кнопки на экране нет вовсе.
   */
  nextLabel: string;
  /** Кнопка недоступна: причина уже написана на ней самой. */
  isNextDisabled: boolean;
  /** Подсказка под карточкой до раскрытия (MINE-08): «Коснитесь карточки — …». */
  revealNote: string;
  secretLabel: string;
  /** Слово раскрыто (`revealedAt`): до этого на экране только карточка (INV-09). */
  isRevealed: boolean;
  /** §3.1: таймер мин — в NORMAL и HARDCORE; null — его в этом режиме нет. */
  timer: { remainingSec: number; totalSec: number } | null;
  /** Предупреждение про секунды под подсказкой; null — в режиме таймера нет. */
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
  /** Первое касание карточки: раскрытие слова и старт таймера мин (правила 1.29). */
  onReveal: () => void;
  /**
   * Заставка-декорация перед экраном (правила 1.37, MINE-13); null — пройдена.
   * Таймера у неё нет: кнопка только пускает к карточке со словом.
   */
  gate: (MineSetupGateTexts & { onPass: () => void }) | null;
  onNext: () => void;
  onQuit: () => void;
};

const MUSIC_ICON_SIZE = 22;
const ARMED_ICON_SIZE = 16;
/** Холст кота 2.0 — 80 в ширину против 64 у простого: ×1.25 держит голову прежней. */
const CAT_SIZE = 138;

/**
 * Экран мин (§6 экран 1): телефон у минирующей команды, слово под плёнкой на
 * карточке — как у объясняющего, одно касание раскрывает его, поля и таймер
 * (правила 1.29). Пустые поля допустимы — в ходу просто будет меньше мин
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
  finalChip,
  nextLabel,
  isNextDisabled,
  revealNote,
  secretLabel,
  isRevealed,
  timer,
  revealTimerNote,
  onChangeField,
  onBlurField,
  editingIndex,
  onStartEditField,
  onMoveField,
  onToggleMusic,
  onReveal,
  gate,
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

        {gate !== null && (
          <MineSetupGate
            buttonLabel={gate.buttonLabel}
            note={gate.note}
            secretLabel={secretLabel}
            tease={gate.tease}
            timerNote={revealTimerNote}
            onPass={gate.onPass}
          />
        )}

        {/* За заставкой — сам экран мин: слово под плёнкой, первое касание
            раскрывает его и запускает таймер (правила 1.29). */}
        {gate === null && (
          <>
            {isRevealed && timer !== null && (
              <TimerBar
                remainingSec={timer.remainingSec}
                testID="mine-setup.timer"
                totalSec={timer.totalSec}
              />
            )}

            {/* Пакость — контекст для выбора мин, поэтому над ними, а не под. */}
            {/* Правила финала — рядом с пакостью: и то и другое ограничивает
            объясняющего, под это минируют (§10 п.5–6). */}
            {isRevealed && (prankLabel !== null || finalChip !== null) && (
              <View className="flex-row flex-wrap gap-2">
                {finalChip !== null && (
                  <Chip label={finalChip} testID="mine-setup.final-chip" variant="accent" />
                )}
                {prankLabel !== null && (
                  <Chip label={prankLabel} testID="mine-setup.prank-chip" variant="dark" />
                )}
              </View>
            )}

            {/* До раскрытия карточка стоит посередине под хитрым котом. Центрируют
            распорки, а не другая обёртка: карточка обязана остаться тем же
            узлом, иначе после первого касания она пересоздалась бы под плёнкой
            и слово пришлось бы открывать второй раз. */}
            {!isRevealed && <View className="flex-1" />}
            {!isRevealed && (
              <View className="items-center">
                <MascotCat emotion="sly" size={CAT_SIZE} />
              </View>
            )}

            <View>
              {/* Шторка — плёнка на самой карточке (правила 1.29, MINE-08): первое
              касание раскрывает слово, показывает поля и запускает таймер.
              Дальше касания только прячут и проявляют слово — минируют втроём,
              и слово не должно лежать открытым весь ввод. */}
              <View className="mb-8">
                <PeekCard
                  secretLabel={secretLabel}
                  testID="mine-setup.word-card"
                  onFirstPeek={onReveal}
                >
                  {/* INV-09: до раскрытия слова в дереве нет — плёнка лежит над пустым слотом. */}
                  {isRevealed && <SecretWord testID="mine-setup.word" word={targetWord} />}
                </PeekCard>
              </View>
              {isRevealed ? (
                <Text className="font-body text-body-md text-cocoa">{hint}</Text>
              ) : (
                <View className="items-center gap-1.5" testID="mine-setup.reveal">
                  <Text className="text-center font-body text-sm text-cocoa">{revealNote}</Text>
                  {/* Про время — томатным: в этой палитре таймеры и опасность одного
                  цвета (DESIGN.md), и предупреждение не теряется в сером тексте. */}
                  {revealTimerNote !== null && (
                    <Text
                      className="text-center font-body-extrabold text-sm text-tomato-deep"
                      testID="mine-setup.reveal-timer-note"
                    >
                      {revealTimerNote}
                    </Text>
                  )}
                </View>
              )}
            </View>

            {!isRevealed && <View className="flex-1" />}

            {/* Поля и кнопка — только после раскрытия: минировать, не видев слова,
            нечего, поэтому и причины «не взглянули на слово» у кнопки нет. */}
            {isRevealed && (
              <>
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
              </>
            )}
          </>
        )}
      </View>
    </Screen>
  );
};
