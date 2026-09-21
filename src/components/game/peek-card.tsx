import type { FC, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { SecretCard } from '@/components/game/secret-card';
import { SpoilerVeil } from '@/components/game/spoiler-veil';

type PeekCardProps = {
  /** Надпись на печати — «секретно!»; висит всегда, в том числе под снятой плёнкой. */
  secretLabel: string;
  /**
   * Плёнка заперта: она возвращается на место и касания больше ничего не
   * открывают. Так истёкший таймер подготовки запирает слово (§6 экран 2).
   */
  isLocked?: boolean;
  /**
   * Плёнки нет и не будет: её снял не этот элемент, а событие снаружи. У судьи
   * старт хода снимает разом все плёнки экрана — и на минах, и здесь (§6
   * экран 3), поэтому карточка обязана уметь открыться не от своего касания.
   */
  isOpen?: boolean;
  /** Первое касание — не только показ: с него стартует таймер экрана. */
  onFirstPeek?: () => void;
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
 * Открытость **выводится**, а не хранится отдельно: своё касание, запирание
 * снаружи и открытие снаружи сходятся в одно значение. Поэтому ни второго
 * состояния, ни `setState` из эффекта (его запрещает React Compiler) не нужно —
 * меняется только прозрачность плёнки.
 */
export const PeekCard: FC<PeekCardProps> = ({
  secretLabel,
  isLocked = false,
  isOpen = false,
  onFirstPeek,
  testID,
  children,
}) => {
  const [isPeeking, setPeeking] = useState(false);
  const [hasPeeked, setHasPeeked] = useState(false);
  const veilOpacity = useSharedValue(1);
  const veilStyle = useAnimatedStyle(() => ({ opacity: veilOpacity.get() }));
  const isUncovered = isOpen || (isPeeking && !isLocked);

  // Анимация запускается из эффекта, а не из тела компонента: присваивание
  // shared value при рендере React Compiler отвергает.
  useEffect(() => {
    veilOpacity.set(withTiming(isUncovered ? 0 : 1, { duration: VEIL_FADE_MS }));
  }, [isUncovered, veilOpacity]);

  const togglePeek = (): void => {
    // Открытую снаружи плёнку возвращать нечем, запертую — нечего открывать.
    if (isLocked || isOpen) return;

    if (!hasPeeked) {
      setHasPeeked(true);
      onFirstPeek?.();
    }

    setPeeking(!isPeeking);
  };

  return (
    <Pressable className="w-full" testID={testID} onPress={togglePeek}>
      <SecretCard>
        {/* Высота строки дисплейного слова (48) держится, даже когда содержимого
            нет: плёнка меряется от этого блока, и без минимума она сжималась бы
            на пустой карточке. Шторка обязана выглядеть одинаково на всех
            экранах — иначе «то же самое место» перестаёт читаться. */}
        <View className="relative min-h-12 w-full justify-center">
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
