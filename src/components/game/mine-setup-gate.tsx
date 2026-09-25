import type { FC } from 'react';
import { Text, View } from 'react-native';

import { PeekCard } from '@/components/game/peek-card';
import { Button } from '@/components/ui/button';
import { MascotCat } from '@/components/ui/mascot-cat';

export type MineSetupGateTexts = {
  /** «Слова здесь нет — оно откроется в такой же карточке на следующем экране…». */
  note: string;
  /** Под плёнкой-декорацией: «Так, а ты точно из команды „Хитрые Совы“?». */
  tease: string;
  /** «Минируют „Хитрые Совы“». */
  buttonLabel: string;
};

type MineSetupGateProps = MineSetupGateTexts & {
  secretLabel: string;
  /** Томатная строка про таймер следующего экрана; null — в режиме его нет. */
  timerNote: string | null;
  onPass: () => void;
};

/** Холст кота 2.0 — 80 в ширину против 64 у простого: ×1.25 держит голову прежней. */
const CAT_SIZE = 138;

/**
 * Заставка экрана мин (§6 экран 1, правила 1.37, MINE-13): пауза, пока телефон
 * доходит до минирующей команды, и декорация. Под плёнкой **нет слова** —
 * касание показывает шутку-проверку; кнопка нажимается сразу и таймер не
 * запускает: он стартует с первого снятия плёнки со слова уже на экране мин.
 * Это единственная такая шторка — у объясняющего и судей плёнка снимает секрет.
 */
export const MineSetupGate: FC<MineSetupGateProps> = ({
  note,
  tease,
  buttonLabel,
  secretLabel,
  timerNote,
  onPass,
}) => (
  // Кнопка прижата к низу, как на всех экранах: палец ждёт её там.
  <View className="flex-1 gap-4" testID="mine-setup.gate">
    <View className="flex-1 items-center justify-center gap-4">
      <MascotCat emotion="sly" size={CAT_SIZE} />

      <PeekCard secretLabel={secretLabel} testID="mine-setup.gate-card">
        {/* Ширина ровно как у плёнки: текст, вылезший за её край, выдал бы
            шутку ещё до касания. */}
        <Text
          className="w-9/10 self-center text-center font-body-bold text-body-xl text-ink"
          numberOfLines={3}
        >
          {tease}
        </Text>
      </PeekCard>

      <View className="items-center gap-1.5">
        <Text className="text-center font-body text-sm text-cocoa">{note}</Text>
        {/* Про время — томатным: в этой палитре таймеры и опасность одного
            цвета (DESIGN.md), и предупреждение не теряется в сером тексте. */}
        {timerNote !== null && (
          <Text className="text-center font-body-extrabold text-sm text-tomato-deep">
            {timerNote}
          </Text>
        )}
      </View>
    </View>

    <Button label={buttonLabel} testID="mine-setup.gate-button" onPress={onPass} />
  </View>
);
