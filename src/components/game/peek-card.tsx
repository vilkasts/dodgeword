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
   * Срок вышел: плёнка возвращается на место сама, но остаётся снимаемой — что
   * под ней, решает содержимое (у объясняющего вместо слова надпись «Время
   * вышло», правила 1.40). Прежний открытый глаз не переживает срок.
   */
  isExpired?: boolean;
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
  isExpired = false,
  isOpen = false,
  onFirstPeek,
  testID,
  children,
}) => {
  // Глаз помнит, до срока или после он открыт: срок закрывает плёнку выводом,
  // а не сбросом из эффекта (React Compiler запрещает setState в эффекте).
  const [peek, setPeek] = useState({ isPeeking: false, isExpiredAtPeek: false });
  const [hasPeeked, setHasPeeked] = useState(false);
  const isPeeking = peek.isPeeking && peek.isExpiredAtPeek === isExpired;
  const veilOpacity = useSharedValue(1);
  const veilStyle = useAnimatedStyle(() => ({ opacity: veilOpacity.get() }));
  const isUncovered = isOpen || isPeeking;

  // Анимация запускается из эффекта, а не из тела компонента: присваивание
  // shared value при рендере React Compiler отвергает.
  useEffect(() => {
    veilOpacity.set(withTiming(isUncovered ? 0 : 1, { duration: VEIL_FADE_MS }));
  }, [isUncovered, veilOpacity]);

  const togglePeek = (): void => {
    // Открытую снаружи плёнку возвращать нечем.
    if (isOpen) return;

    if (!hasPeeked) {
      setHasPeeked(true);
      onFirstPeek?.();
    }

    setPeek({ isPeeking: !isPeeking, isExpiredAtPeek: isExpired });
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
