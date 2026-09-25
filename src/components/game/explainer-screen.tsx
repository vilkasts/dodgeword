import type { FC } from 'react';
import { Text, View } from 'react-native';

import { DisarmPanel } from '@/components/game/disarm-panel';
import type { DisarmPanelProps } from '@/components/game/disarm-panel';
import { PeekCard } from '@/components/game/peek-card';
import { SecretWord } from '@/components/game/secret-word';
import { TempoCard } from '@/components/game/tempo-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { CloseButton } from '@/components/ui/close-button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { TimerBar } from '@/components/ui/timer-bar';

type ExplainerScreenProps = {
  /** Ярлык-капс шапки: «РАУНД 2». */
  roundLabel: string;
  /** Заголовок: «Объясняет Кит 1» — тот, кто держит телефон сейчас (§4). */
  explainerLabel: string;
  /** Подпись под заголовком: «мины ставили Хитрые Совы» (§4, именительный). */
  minedByLabel: string;
  /** Подпись крестика: выход один — из партии. */
  quitLabel: string;
  targetWord: string;
  /** «Мин на слове: 4» — строка над карточкой; число, а не сами мины (§6). */
  mineCountLabel: string;
  /** Активная пакость: название и описание; null — соперник ничего не купил. */
  prank: { label: string; name: string; description: string } | null;
  /** «Финал: без жестов · Мин +2» — правила финального хода; null — не финал. */
  finalChip: string | null;
  /**
   * Выбор темпа; null до раунда 2 — там темп всегда обычный (§5, EXPL-02).
   * Таймером не ограничен: решение приходит от увиденного слова.
   */
  tempo: {
    label: string;
    note: string;
    options: readonly {
      /** Готовый testID: собирать его из идентификатора темпа значило бы
          менять регистр строки в коде, чего проект избегает. Он же ключ. */
      testID: string;
      title: string;
      durationLabel: string;
      multiplierLabel: string | null;
      isSelected: boolean;
      /** «Темп вслепую» после раскрытия слова: выбор заперт (§10 п.6). */
      isDisabled: boolean;
      onPress: () => void;
    }[];
  } | null;
  /** Разминирование; null до 4-го раунда — там его нет вовсе (EXPL-07). */
  disarm: DisarmPanelProps | null;
  /** Строка под карточкой: своя до раскрытия, во время отсчёта и после запирания. */
  hint: string;
  secretLabel: string;
  readyLabel: string;
  /** Слово раскрыто хотя бы раз: до этого его нет в дереве (INV-09). */
  isRevealed: boolean;
  /** Таймер истёк: плёнка заперта, дальше ведёт кнопка (§6 экран 2). */
  isTimeUp: boolean;
  timer: { remainingSec: number; totalSec: number };
  onReveal: () => void;
  onReady: () => void;
  onQuit: () => void;
};

/**
 * Экран объясняющего (§6 экран 2), состояние `EXPLAINER_SETUP` автомата §15.
 *
 * Шторки как отдельного экрана здесь нет: секрет — только слово, а число мин,
 * пакость и таймер объясняющему положено видеть с порога. Карточка слова
 * открывается касанием, оно же запускает таймер; пока идут секунды, слово
 * можно закрывать и открывать снова.
 *
 * По нулю таймера слово запирается, и **тогда** оживает кнопка: автоперехода
 * нет (правила 1.13) — момент передачи телефона выбирает человек.
 */
export const ExplainerScreen: FC<ExplainerScreenProps> = ({
  roundLabel,
  explainerLabel,
  minedByLabel,
  quitLabel,
  targetWord,
  mineCountLabel,
  prank,
  finalChip,
  tempo,
  disarm,
  hint,
  secretLabel,
  readyLabel,
  isRevealed,
  isTimeUp,
  timer,
  onReveal,
  onReady,
  onQuit,
}) => (
  <Screen isScrollable testID="explainer">
    <View className="flex-1 gap-4">
      <ScreenHeader
        action={
          <CloseButton
            accessibilityLabel={quitLabel}
            testID="explainer.btn-quit"
            onPress={onQuit}
          />
        }
        label={roundLabel}
        subtitle={minedByLabel}
        title={explainerLabel}
        titleTestID="explainer.title"
      />

      <TimerBar
        remainingSec={timer.remainingSec}
        testID="explainer.timer"
        totalSec={timer.totalSec}
      />

      {/* Карточка стоит в середине свободного места, а не сразу под таймером:
          это главное на экране, и взгляд должен попадать в неё, а не скользить
          по шапке. */}
      <View className="flex-1 justify-center gap-3">
        <Text
          className="text-center font-body-bold text-body-md text-ink"
          testID="explainer.mine-count"
        >
          {mineCountLabel}
        </Text>

        <PeekCard
          isLocked={isTimeUp}
          secretLabel={secretLabel}
          testID="explainer.word-card"
          onFirstPeek={onReveal}
        >
          {/* Место под слово занято всегда — ровно строка дисплейного кегля (48).
              Без этого появление текста растягивало карточку на пару пикселей,
              и в момент раскрытия весь экран ниже дёргался вниз. */}
          <View className="h-12 w-full justify-center">
            {/* До первого касания слова нет в дереве, после запирания — снова нет
                (INV-09): плёнка прячет карточку, а не текст под ней. */}
            {isRevealed && !isTimeUp && <SecretWord testID="explainer.word" word={targetWord} />}
          </View>
        </PeekCard>

        {/* Две строки зарезервированы: подсказка меняется трижды за экран
            (закрыто → открыто → заперто), и разной длиной она двигала бы всё
            ниже себя. Та же поправка, что у ошибки поля на экране мин. */}
        <Text className="mt-4 h-10 text-center font-body text-body-md text-cocoa" numberOfLines={2}>
          {hint}
        </Text>
      </View>

      {tempo !== null && (
        <View className="gap-2">
          <View className="gap-0.5">
            <Text className="font-body-extrabold text-label uppercase text-cocoa">
              {tempo.label}
            </Text>
            <Text className="font-body text-body-sm text-cocoa">{tempo.note}</Text>
          </View>

          <View className="flex-row items-start gap-2">
            {tempo.options.map((option, index) => (
              <TempoCard
                durationLabel={option.durationLabel}
                isDisabled={option.isDisabled}
                isSelected={option.isSelected}
                key={option.testID}
                multiplierLabel={option.multiplierLabel}
                testID={option.testID}
                // Стороны крена чередуются (DESIGN.md): нечётная влево, чётная вправо.
                tilt={index % 2 === 0 ? 'left' : 'right'}
                title={option.title}
                onPress={option.onPress}
              />
            ))}
          </View>
        </View>
      )}

      {/* Правила финала — над пакостью: и то и другое ограничивает объясняющего. */}
      {finalChip !== null && (
        <View className="flex-row">
          <Chip label={finalChip} testID="explainer.final-chip" variant="accent" />
        </View>
      )}

      {prank !== null && (
        <Card testID="explainer.prank">
          <View className="gap-1.5">
            <Text className="font-body-extrabold text-label uppercase text-cocoa">
              {prank.label}
            </Text>
            <Text className="font-body-extrabold text-body-lg text-ink">{prank.name}</Text>
            <Text className="font-body text-body-md text-cocoa">{prank.description}</Text>
          </View>
        </Card>
      )}

      {disarm !== null && <DisarmPanel {...disarm} />}

      {/* Ждать конца отсчёта не нужно (правила 1.14): таймер ограничивает,
          сколько можно смотреть на слово, а не сколько сидеть на экране.
          Условие одно — слово должно быть хоть раз открыто: уход с неувиденным
          словом это не быстрое решение, а промах. */}
      <Button
        isDisabled={!isRevealed}
        label={readyLabel}
        testID="explainer.btn-ready"
        onPress={onReady}
      />
    </View>
  </Screen>
);
