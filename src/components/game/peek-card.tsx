import type { FC, ReactNode } from 'react';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { SecretCard } from '@/components/game/secret-card';
import { SpoilerVeil } from '@/components/game/spoiler-veil';

type PeekCardProps = {
  /** Надпись на печати — «секретно!»; висит всегда, в том числе под снятой плёнкой. */
  secretLabel: string;
  testID?: string;
  children: ReactNode;
};

/** Растворение, а не щелчок: глаз успевает увидеть, что слой уходит. */
const VEIL_FADE_MS = 220;

/**
 * Карточка секрета под плёнкой-спойлером: касание проявляет содержимое,
 * повторное — возвращает плёнку (§6, правило шторки).
 *
 * Две разные вещи обещают одно и то же — шторка до раскрытия и слово после
 * него, — поэтому оболочка общая: разъедься они хоть наклоном, хоть скоростью
 * растворения, и «то же самое место» перестало бы читаться как то же самое.
 *
 * Содержимое приходит **узлом**, а не функцией, как в `RevealGate`: там до
 * касания секрета не должно быть в дереве (INV-09), здесь он уже раскрыт —
 * плёнка прячет его от соседей по столу, а не от игрока.
 */
export const PeekCard: FC<PeekCardProps> = ({ secretLabel, testID, children }) => {
  const [isPeeking, setPeeking] = useState(false);
  const veilOpacity = useSharedValue(1);
  const veilStyle = useAnimatedStyle(() => ({ opacity: veilOpacity.get() }));

  const togglePeek = (): void => {
    const isNextPeeking = !isPeeking;

    setPeeking(isNextPeeking);
    // `.set()`, а не `.value =`: React Compiler считает shared value неизменяемым
    // в теле компонента и присваивание через `.value` отвергает линтом.
    veilOpacity.set(withTiming(isNextPeeking ? 0 : 1, { duration: VEIL_FADE_MS }));
  };

  return (
    <Pressable className="w-full" testID={testID} onPress={togglePeek}>
      <SecretCard>
        <View className="relative w-full">
          {children}

          {/* Плёнка поверх содержимого, а не стиль содержимого: под ней обычный
              текст, и он читается сразу, как только плёнка растворилась.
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

      {/* Печать говорит не «здесь что-то закрыто», а «этот экран не для чужих
          глаз», поэтому остаётся на месте и при проявленном содержимом. */}
      <View className="absolute -bottom-3.5 right-4 rotate-2 rounded-full bg-ink px-3.5 py-1.5">
        <Text className="font-body-extrabold text-body-sm text-butter">{secretLabel}</Text>
      </View>
    </Pressable>
  );
};
