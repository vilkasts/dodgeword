import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';

import { PeekCard } from '@/components/game/peek-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { CloseButton } from '@/components/ui/close-button';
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
  /** Активное усложнение: название и описание; null — ничего не покупали. */
  curse: { label: string; name: string; description: string } | null;
  bombWordsLabel: string;
  bombWords: readonly JudgeBombWord[];
  /** Строка вместо списка, когда мин нет: в HARDCORE их могли не успеть вписать. */
  emptyLabel: string;
  /** Идёт ли ход: до старта мины неактивны, а кнопка внизу запускает таймер. */
  isRunning: boolean;
  startLabel: string;
  guessedLabel: string;
  timer: { remainingSec: number; totalSec: number };
  onStart: () => void;
  onGuessed: () => void;
  /** Касание мины (§6 экран 3): в EASY это сразу подрыв, в остальных — вопрос. */
  onHitBomb: (bombWord: string) => void;
  onQuit: () => void;
};

/** Плашка мины ниже минимальных 44 — зону касания добирает вылет. */
const MINES_PER_ROW = 2;

/** Мины парами: ряд из двух плиток, последняя нечётная остаётся в своей колонке. */
const toRows = (bombs: readonly JudgeBombWord[]): readonly (readonly JudgeBombWord[])[] => {
  const rows: JudgeBombWord[][] = [];

  for (const bomb of bombs) {
    const last = rows[rows.length - 1];

    if (last === undefined || last.length === MINES_PER_ROW) rows.push([bomb]);
    else last.push(bomb);
  }

  return rows;
};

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
  curse,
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
}) => {
  const bombRows = toRows(bombWords);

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
            <Text className="font-display text-display-md text-ink" testID="judge.word">
              {targetWord}
            </Text>
          </View>
        </PeekCard>

        {curse !== null && (
          <Card testID="judge.curse">
            <View className="gap-1.5">
              <Text className="font-body-extrabold text-label uppercase text-cocoa">
                {curse.label}
              </Text>
              <Text className="font-body-extrabold text-body-lg text-ink">{curse.name}</Text>
              <Text className="font-body text-body-md text-cocoa">{curse.description}</Text>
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

            {/* По две в строке, ширина у каждой своя — по слову: одинаковые
              плитки читались бы клавиатурой, разные — россыпью мин.
              Зазор 36, а не 16: рожки торчат на 10 за плашку с каждой стороны,
              и между двумя плитками их «съедается» 20. Воздуха остаётся ровно
              16 — столько и просили. */}
            <View className="gap-9 pt-4">
              {bombRows.map((row) => (
                <View
                  className="flex-row items-center gap-9"
                  key={row.map((bomb) => bomb.word).join('|')}
                >
                  {row.map((bomb) => {
                    // Номер мины тот же, что видел объясняющий: список полный,
                    // снятая стоит на своём месте (TRAP-09, правила 1.18).
                    const number = bombWords.indexOf(bomb) + 1;
                    // До старта снятая неотличима от остальных: серый контур
                    // под плёнкой выдал бы само разминирование (JUDGE-01).
                    const isDisarmedShown = bomb.isDisarmed && isRunning;

                    return (
                      <Pressable
                        accessibilityRole="button"
                        className="shrink"
                        disabled={bomb.isHit || bomb.isBlasting || isDisarmedShown}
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
              ))}
            </View>
          </View>
        )}

        <View className="flex-1" />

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
