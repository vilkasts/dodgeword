import type { FC } from 'react';
import { View } from 'react-native';

import { SwordIcon } from '@/components/ui/sword-icon';

/** Длина меча; коробка пары — квадрат той же стороны (`h-24 w-24` = 96). */
const SWORD_SIZE = 96;

/**
 * Два меча накрест — неподвижная пара для экранов противостояния (вход в
 * финал). Живая, съезжающаяся пара — в `setup/versus-overlay.tsx`; угол у них
 * общий, 38°, здесь он токеном `rotate-sword` (tailwind.config.js).
 *
 * Центр viewBox меча — середина клинка, поэтому оба поворачиваются вокруг
 * одной точки и скрещиваются клинками, а не рукоятями (DESIGN.md).
 *
 * Та же точка делает рисунок пары несимметричным по высоте: тяжёлые навершия
 * после наклона уходят вниз дальше, чем острия поднимаются. Замер в браузере
 * (2026-09-25): чернила пары на 96 — 73 в высоту, их середина на 9,4 ниже
 * середины коробки. Поэтому пара приподнята на 10 (`-translate-y-2.5`):
 * рядом со зверями, центрованными по чернилам (`isInkCentered`), мечи иначе
 * стояли ниже. Сдвиг не трогает раскладку — коробка остаётся на месте.
 */
export const CrossedSwords: FC = () => (
  <View className="h-24 w-24 -translate-y-2.5 items-center justify-center">
    <View className="absolute -rotate-sword">
      <SwordIcon size={SWORD_SIZE} />
    </View>
    <View className="absolute rotate-sword">
      <SwordIcon size={SWORD_SIZE} />
    </View>
  </View>
);
