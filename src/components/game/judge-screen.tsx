import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PeekCard } from '@/components/game/peek-card';
import { SecretWord } from '@/components/game/secret-word';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { CloseButton } from '@/components/ui/close-button';
import { AnswerTracker } from '@/components/game/answer-tracker';
import { MinePlate } from '@/components/ui/mine-plate';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { TimerBar } from '@/components/ui/timer-bar';

/** Мина в списке: слово, идёт ли по ней взрыв и потухла ли она уже (§8). */
export type JudgeBombWord = {
  word: string;
  isBlasting: boolean;
  isHit: boolean;
  /** Снята разминированием (правила 1.18): после старта серая и не нажимается. */
  isDisarmed: boolean;
};

type JudgeScreenProps = {
  roundLabel: string;
  /** Заголовок: «Судят Хитрые Совы» — команда, у которой телефон (§4). */
  judgingLabel: string;
  /** Подпись: «объясняет Кит 1» — кого слушать (§4). */
  explainerLabel: string;
  quitLabel: string;
  /** «Быстрый · 30 с» — что выбрал соперник. */
  tempoLabel: string;
  /** Ярлык над словом — живёт под той же плёнкой, что и само слово. */
  wordLabel: string;
  /** Надпись на печати карточки слова — «секретно!». */
  secretLabel: string;
  targetWord: string;
  /** Активная пакость: название и описание; null — ничего не покупали. */
  prank: { label: string; name: string; description: string } | null;
  /** «Финал: без жестов · Мин +2» — правила финального хода; null — не финал. */
  finalChip: string | null;
  bombWordsLabel: string;
  bombWords: readonly JudgeBombWord[];
  /** Строка вместо списка, когда мин нет: в HARDCORE их могли не успеть вписать. */
  emptyLabel: string;
  /** Идёт ли ход: до старта мины неактивны, а кнопка внизу запускает таймер. */
  isRunning: boolean;
  startLabel: string;
  guessedLabel: string;
  timer: { remainingSec: number; totalSec: number };
  /**
   * HARDCORE (правила 1.25): попытки и подписи ряда «Мимо»; null — в режиме
   * ответы не считают, и ряда нет вовсе (JUDGE-12).
   */
  answers: JudgeAnswers | null;
  onStart: () => void;
  onGuessed: () => void;
  /** Касание мины (§6 экран 3): в EASY это сразу подрыв, в остальных — вопрос. */
  onHitBomb: (bombWord: string) => void;
  onQuit: () => void;
};

export type JudgeAnswers = {
  used: number;
  total: number;
  missLabel: string;
  leftLabel: string;
  onMiss: () => void;
};

/** Плитка мины 36 — ниже минимальных 44; зону касания добирает вылет. */
const MINE_HIT_SLOP = 4;

/**
 * Россыпь, а не таблица: каждая мина получает свой сдвиг вниз и крен из
 * этого узора — по номеру, поэтому у мины он постоянный и между рендерами
 * не прыгает (класс трансформации на живом элементе не меняется).
 * Девять мест — больше мин за ход не бывает (7 в пятом раунде + 2
 * докупленные); по модулю узор всё равно не сломается, если норму поднимут.
 */
const SCATTER = [
  'mt-1 -rotate-2',
  'mt-5 rotate-1',
  'mt-0 rotate-3',
  'mt-4 -rotate-1',
  'mt-2 rotate-2',
  'mt-6 -rotate-3',
  'mt-0 rotate-1',
  'mt-3 -rotate-2',
  'mt-1 rotate-2',
] as const;

const scatterClass = (index: number): string => SCATTER[index % SCATTER.length] ?? '';

/**
 * Экран судьи (§6 экран 3): один на оба состояния хода — `JUDGE_SETUP` до
 * «Старта» и `RUNNING` после. Раньше это были два экрана, но второй ничего не
 * добавлял: те же мины, то же слово, только таймер пошёл.
 *
 * Слово показано открыто: мины ставила эта же команда и под это же слово —
 * прятать от неё нечего, а судить, не видя слова, нельзя.
 */
export const JudgeScreen: FC<JudgeScreenProps> = ({
  roundLabel,
  judgingLabel,
  explainerLabel,
  quitLabel,
  tempoLabel,
  wordLabel,
  targetWord,
  prank,
  finalChip,
  secretLabel,
  bombWordsLabel,
  bombWords,
  emptyLabel,
  isRunning,
  startLabel,
  guessedLabel,
  timer,
  onStart,
  onGuessed,
  onHitBomb,
  onQuit,
  answers,
}) => {
  return (
    <Screen isScrollable testID="judge">
      <View className="flex-1 gap-4">
        <ScreenHeader
          action={
            <CloseButton accessibilityLabel={quitLabel} testID="judge.btn-quit" onPress={onQuit} />
          }
          label={roundLabel}
          subtitle={explainerLabel}
          title={judgingLabel}
          titleTestID="judge.title"
        />

        <TimerBar
          remainingSec={timer.remainingSec}
          testID="judge.timer"
          totalSec={timer.totalSec}
        />

        <View className="flex-row">
          <Chip label={tempoLabel} testID="judge.tempo" variant="dark" />
        </View>

        {/* Слово под плёнкой вместе со своим ярлыком: телефон лежит на столе,
          и чужой взгляд не должен подобрать его мимоходом. Касание проявляет,
          повторное — прячет обратно. */}
        <PeekCard
          isOpen={isRunning}
          secretLabel={secretLabel}
          testID="judge.word-card"
          onFirstPeek={onStart}
        >
          <View className="h-12 w-full items-center justify-center gap-1">
            <Text className="font-body-extrabold text-label uppercase text-cocoa">{wordLabel}</Text>
            <SecretWord size="md" testID="judge.word" word={targetWord} />
          </View>
        </PeekCard>

        {/* Правила финала — над пакостью: и то и другое ограничивает объясняющего. */}
        {finalChip !== null && (
          <View className="flex-row">
            <Chip label={finalChip} testID="judge.final-chip" variant="accent" />
          </View>
        )}

        {prank !== null && (
          <Card testID="judge.prank">
            <View className="gap-1.5">
              <Text className="font-body-extrabold text-label uppercase text-cocoa">
                {prank.label}
              </Text>
              <Text className="font-body-extrabold text-body-lg text-ink">{prank.name}</Text>
              <Text className="font-body text-body-md text-cocoa">{prank.description}</Text>
            </View>
          </Card>
        )}

        {/* Мины видны с самого начала, но под плёнкой: сколько их и какой они
          длины — судье знать положено, а что на них написано, он увидит со
          «Стартом». Касание плёнки его и запускает. */}
        {bombWords.length === 0 ? (
          <Text className="font-body text-body-md text-cocoa" testID="judge.bombs-empty">
            {emptyLabel}
          </Text>
        ) : (
          <View className="gap-1.5">
            <Text className="font-body-extrabold text-label uppercase text-cocoa">
              {bombWordsLabel}
            </Text>

            {/* Россыпью, а не по две в строке: минное поле, а не таблица.
              Ширина у каждой своя — по слову. Зазоры от рожков: они торчат на
              10 с каждой стороны, поэтому 32 по горизонтали — это 12 воздуха,
              по вертикали столько же плюс сдвиги узора. */}
            <View className="flex-row flex-wrap items-start justify-center gap-x-8 gap-y-8 pt-4">
              {bombWords.map((bomb, index) => {
                // Номер мины тот же, что видел объясняющий: список полный,
                // снятая стоит на своём месте (MINE-09, правила 1.18).
                const number = index + 1;
                // До старта снятая неотличима от остальных: серый контур
                // под плёнкой выдал бы само разминирование (JUDGE-01).
                const isDisarmedShown = bomb.isDisarmed && isRunning;

                return (
                  <Pressable
                    accessibilityRole="button"
                    className={`shrink ${scatterClass(index)}`}
                    disabled={bomb.isHit || bomb.isBlasting || isDisarmedShown}
                    hitSlop={MINE_HIT_SLOP}
                    key={bomb.word}
                    testID={`judge.bomb-${number}`}
                    // До старта любое касание плёнки запускает ход, и только
                    // потом мина становится миной (§6 экран 3).
                    onPress={() => (isRunning ? onHitBomb(bomb.word) : onStart())}
                  >
                    {/* Снятая после старта выглядит как сработавшая: для
                        судьи обе значат «больше не стреляет». */}
                    <MinePlate
                      isBlasting={bomb.isBlasting}
                      isSpent={bomb.isHit || isDisarmedShown}
                      isVeiled={!isRunning}
                      label={bomb.word}
                      variant="tile"
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <View className="flex-1" />

        {/* До старта отвечать не на что, поэтому ряд появляется со «Стартом». */}
        {isRunning && answers !== null && <AnswerTracker {...answers} />}

        {isRunning ? (
          <Button
            label={guessedLabel}
            testID="judge.btn-guessed"
            variant="success"
            onPress={onGuessed}
          />
        ) : (
          <Button label={startLabel} testID="judge.btn-start" onPress={onStart} />
        )}
      </View>
    </Screen>
  );
};
