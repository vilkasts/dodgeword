import type { FC, ReactNode } from 'react';
import { Text, View } from 'react-native';

import { PeekCard } from '@/components/game/peek-card';
import { Button } from '@/components/ui/button';
import { MascotCat } from '@/components/ui/mascot-cat';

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

/** Холст кота 2.0 — 80 в ширину против 64 у простого: ×1.25 держит голову прежней. */
const CAT_SIZE = 138;

/**
 * Шторка (§6, «правило шторки»): любой экран с секретом открывается скрытым,
 * показывает его только явное касание, и от этого момента (`revealedAt`)
 * считаются все таймеры экрана — MINE-08, EXPL-01, JUDGE-01.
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
  if (isRevealed) return <>{children()}</>;

  return (
    // Кнопка прижата к низу, как на всех экранах: палец ждёт её там, а не
    // посреди экрана, где она оказывалась бы на разной высоте от содержимого.
    <View className="flex-1 gap-4" testID={testID}>
      <View className="flex-1 items-center justify-center gap-4">
        <MascotCat emotion="sly" size={CAT_SIZE} />

        <PeekCard secretLabel={secretLabel} testID={`${testID}-card`}>
          {/* Ширина ровно как у плёнки: текст, вылезший за её край, выдал бы
              вопрос ещё до касания. */}
          <Text
            className="w-9/10 self-center text-center font-body-bold text-body-xl text-ink"
            numberOfLines={3}
          >
            {teaseText}
          </Text>
        </PeekCard>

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
