import { type FC, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { reelIndexAt, reelStepAt } from './reel-timing';

import { TEAM_ADJECTIVE_IDS, TEAM_NOUN_IDS, teamDisplayName } from '@/game';
import type { TeamNameLists } from '@/game';

type ReelSpin = { steps: number; durationMs: number };

type ReelNamePlateProps = {
  lists: TeamNameLists;
  adjectiveIndex: number;
  nounIndex: number;
  /** Те же объекты, что у барабанов: одинаковые шаги и время — один такт. */
  adjectiveSpin: ReelSpin;
  nounSpin: ReelSpin;
  spinToken: number;
  isTiltedLeft: boolean;
  /** Слово на барабане существительных сменилось — такт для вибрации. */
  onNounStep?: () => void;
  testID: string;
};

/** Токен, с которого барабан начинает жизнь: всё, что больше, — прокрутка. */
const FIRST_SHOW_TOKEN = 0;
/**
 * В начале прокрутки слова меняются каждые ~20 мс, быстрее, чем моторчик
 * успевает отщёлкнуть: такие такты сливаются в гул. Реже этого — пропуск.
 */
const MIN_TICK_GAP_MS = 35;

/** Сколько шагов каждому барабану осталось до остановки. */
type Remaining = { token: number; adjective: number; noun: number };

/**
 * Наклейка с названием команды (§4 п.1, SETUP-05): пока барабаны крутятся,
 * в ней меняются слова, стоящие в их центре, в том же темпе; встаёт она на
 * название вместе с барабанами. Порядок слов — шаблон языка (`teamDisplayName`),
 * поэтому наклейка собирает целое название, а не два слова рядом.
 *
 * Текст нельзя менять на UI-потоке, поэтому такт считается на JS по кадрам
 * (`requestAnimationFrame`) той же кривой, что у барабанов (`reel-timing.ts`).
 * Состояние живёт здесь: 30 смен слова за прокрутку перерисовывают только
 * наклейку, а не экран с лентой зверей.
 */
export const ReelNamePlate: FC<ReelNamePlateProps> = ({
  lists,
  adjectiveIndex,
  nounIndex,
  adjectiveSpin,
  nounSpin,
  spinToken,
  isTiltedLeft,
  onNounStep,
  testID,
}) => {
  const [remaining, setRemaining] = useState<Remaining>({
    token: FIRST_SHOW_TOKEN,
    adjective: 0,
    noun: 0,
  });
  const onNounStepRef = useRef(onNounStep);

  useEffect(() => {
    onNounStepRef.current = onNounStep;
  }, [onNounStep]);

  useEffect(() => {
    if (spinToken === FIRST_SHOW_TOKEN) return;

    const startedAt = Date.now();
    const endsAt = Math.max(adjectiveSpin.durationMs, nounSpin.durationMs);
    let lastNoun = nounSpin.steps;
    let lastTickAt = -MIN_TICK_GAP_MS;
    let frame = 0;

    const onFrame = () => {
      const elapsed = Date.now() - startedAt;
      const adjective =
        adjectiveSpin.steps - reelStepAt(adjectiveSpin.steps, adjectiveSpin.durationMs, elapsed);
      const noun = nounSpin.steps - reelStepAt(nounSpin.steps, nounSpin.durationMs, elapsed);

      setRemaining((prev) =>
        prev.token === spinToken && prev.adjective === adjective && prev.noun === noun
          ? prev
          : { token: spinToken, adjective, noun },
      );

      if (noun !== lastNoun) {
        lastNoun = noun;

        if (elapsed - lastTickAt >= MIN_TICK_GAP_MS) {
          lastTickAt = elapsed;
          onNounStepRef.current?.();
        }
      }

      if (elapsed < endsAt) frame = requestAnimationFrame(onFrame);
    };

    frame = requestAnimationFrame(onFrame);

    return () => cancelAnimationFrame(frame);
  }, [adjectiveSpin, nounSpin, spinToken]);

  // Прокрутку запросили, а первый кадр ещё не пришёл: показывать уже готовое
  // название нельзя — оно выдало бы результат заранее.
  const isPending = remaining.token !== spinToken;
  const adjectiveLeft = isPending ? adjectiveSpin.steps : remaining.adjective;
  const nounLeft = isPending ? nounSpin.steps : remaining.noun;
  const name = teamDisplayName(lists, {
    adjectiveId:
      TEAM_ADJECTIVE_IDS[reelIndexAt(adjectiveIndex, adjectiveLeft, TEAM_ADJECTIVE_IDS.length)] ??
      '',
    nounId: TEAM_NOUN_IDS[reelIndexAt(nounIndex, nounLeft, TEAM_NOUN_IDS.length)] ?? '',
  });

  return (
    // Наклейки команд кренятся в разные стороны — как и на слое мечей. Крен
    // задаётся ключом, а не сменой класса: NativeWind не переживает смену
    // класса-трансформации у живого элемента (nativewind#1536).
    <View
      className={isTiltedLeft ? 'relative -rotate-1' : 'relative rotate-1'}
      key={isTiltedLeft ? 'tilt-left' : 'tilt-right'}
    >
      <View className="absolute inset-0 translate-x-0.75 translate-y-0.75 rounded-btn-sm bg-ink" />
      <View className="min-w-plate items-center rounded-btn-sm border-2 border-ink bg-honey px-6 py-3">
        <Text className="font-display text-display-sm text-ink" testID={testID}>
          {name}
        </Text>
      </View>
    </View>
  );
};
