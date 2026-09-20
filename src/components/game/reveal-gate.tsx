import type { FC, ReactNode } from 'react';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { SecretCard } from '@/components/game/secret-card';
import { SpoilerVeil } from '@/components/game/spoiler-veil';
import { Button } from '@/components/ui/button';
import { Cat } from '@/components/ui/cat';

type RevealGateProps = {
  /** §2 RevealGate: раскрыта ли шторка; приходит из `turn.revealedAt` экрана. */
  isRevealed: boolean;
  /** Заголовок шторки; null — экран уже назвал происходящее в своей шапке. */
  title: string | null;
  note: string;
  /**
   * Вторая строка под первой — предупреждение про таймер (HARDCORE, §3.1).
   * null — в этом режиме таймера нет и предупреждать не о чем.
   */
  timerNote: string | null;
  buttonLabel: string;
  /** Надпись на печати рубашки — «секретно!». */
  secretLabel: string;
  /**
   * Фраза-проверка под плёнкой: «Так, а ты точно из команды „Ленивые Коты“?».
   * До касания — рябящий прямоугольник, после — вопрос.
   */
  teaseText: string;
  testID: string;
  /**
   * Секрет **функцией**, а не узлом: узел вычислился бы у вызывающего и до
   * касания уже лежал бы в дереве — INV-09 запрещает именно это, а не показ.
   */
  children: () => ReactNode;
  onReveal: () => void;
};

const CAT_SIZE = 110;

/** Растворение, а не щелчок: глаз успевает увидеть, что слой уходит. */
const VEIL_FADE_MS = 220;

/**
 * Шторка (§6, «правило шторки»): любой экран с секретом открывается скрытым,
 * показывает его только явное касание, и от этого момента (`revealedAt`)
 * считаются все таймеры экрана — TRAP-08, EXPL-01, JUDGE-01.
 *
 * Дальше ведёт только кнопка. Касание по карточке растворяет плёнку и
 * показывает проверку «ты точно из нужной команды?» — отклик есть, а секрет
 * не раскрывается случайным тыком.
 */
export const RevealGate: FC<RevealGateProps> = ({
  isRevealed,
  title,
  note,
  timerNote,
  buttonLabel,
  secretLabel,
  teaseText,
  testID,
  children,
  onReveal,
}) => {
  const [isTeaseShown, setTeaseShown] = useState(false);
  const veilOpacity = useSharedValue(1);
  const veilStyle = useAnimatedStyle(() => ({ opacity: veilOpacity.get() }));

  const toggleTease = (): void => {
    const isNextShown = !isTeaseShown;
    setTeaseShown(isNextShown);
    // `.set()`, а не `.value =`: React Compiler считает shared value неизменяемым
    // в теле компонента и присваивание через `.value` отвергает линтом.
    veilOpacity.set(withTiming(isNextShown ? 0 : 1, { duration: VEIL_FADE_MS }));
  };

  if (isRevealed) return <>{children()}</>;

  return (
    // Кнопка прижата к низу, как на всех экранах: палец ждёт её там, а не
    // посреди экрана, где она оказывалась бы на разной высоте от содержимого.
    <View className="flex-1 gap-4" testID={testID}>
      <View className="flex-1 items-center justify-center gap-4">
        <Cat mood="covered" size={CAT_SIZE} />

        <Pressable className="w-full" testID={`${testID}-card`} onPress={toggleTease}>
          <SecretCard>
            <View className="relative w-full">
              {/* Ширина ровно как у плёнки: текст, вылезший за её край, выдал бы
                  вопрос ещё до касания. */}
              <Text
                className="w-9/10 self-center text-center font-body-bold text-body-xl text-ink"
                numberOfLines={3}
              >
                {teaseText}
              </Text>

              {/* Плёнка поверх текста, а не стиль текста: фраза остаётся обычным
                  Text и читается сразу, как только плёнка растворилась.
                  Отрицательный inset равен padding карточки (px-6 py-6): слой
                  совпадает с карточкой, и проценты плёнки считаются от неё. */}
              <Animated.View
                className="pointer-events-none absolute -inset-6 items-center justify-center"
                style={veilStyle}
              >
                <SpoilerVeil />
              </Animated.View>
            </View>
          </SecretCard>

          {/* Печать висит всегда, в том числе под снятой плёнкой: она говорит не
              «здесь что-то закрыто», а «этот экран не для чужих глаз». */}
          <View className="absolute -bottom-3.5 right-4 rotate-2 rounded-full bg-ink px-3.5 py-1.5">
            <Text className="font-body-extrabold text-body-sm text-butter">{secretLabel}</Text>
          </View>
        </Pressable>

        <View className="items-center gap-1.5">
          {title !== null && (
            <Text className="text-center font-body-extrabold text-body-lg text-ink">{title}</Text>
          )}
          <Text className="text-center font-body text-sm text-cocoa">{note}</Text>
          {/* Про время — томатным: в этой палитре таймеры и опасность одного
              цвета (DESIGN.md), и предупреждение не теряется в сером тексте. */}
          {timerNote !== null && (
            <Text
              className="text-center font-body-extrabold text-sm text-tomato-deep"
              testID={`${testID}-timer-note`}
            >
              {timerNote}
            </Text>
          )}
        </View>
      </View>

      <Button label={buttonLabel} testID={`${testID}-button`} onPress={onReveal} />
    </View>
  );
};
