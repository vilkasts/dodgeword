import type { FC, ReactNode } from 'react';
import { Text, View } from 'react-native';

import { BombIcon } from '@/components/ui/bomb-icon';
import { Card } from '@/components/ui/card';
import { LightningIcon } from '@/components/ui/lightning-icon';
import { MineIcon } from '@/components/ui/mine-icon';
import { SVG_COLORS } from '@/components/ui/svg-colors';
import type { EveningTitleId, EveningTitleRow } from '@/hooks/use-evening-title-rows';

type EveningTitlesCardProps = {
  label: string;
  rows: readonly EveningTitleRow[];
  testID: string;
};

const ICON_SIZE = 32;

/**
 * Значок звания: «Сапёр» — мина (его мины срабатывали), «Ходячая мина» —
 * томатная бомба (подрывы), «Спринтер» — молния (быстрые темпы).
 */
const ICON_BY_TITLE: Record<EveningTitleId, ReactNode> = {
  sapper: <MineIcon fill={SVG_COLORS.blast} size={ICON_SIZE} stroke={SVG_COLORS.ink} />,
  'walking-mine': <BombIcon size={ICON_SIZE} />,
  sprinter: <LightningIcon size={ICON_SIZE} />,
};

/**
 * EVENING-03 (§14, правила 1.33): звания вечера на экране итога. Только
 * присуждённые — пустых строк «никто» нет, их отсекает шаг выше.
 */
export const EveningTitlesCard: FC<EveningTitlesCardProps> = ({ label, rows, testID }) => (
  <Card testID={testID}>
    <View className="gap-3">
      <Text className="font-body-extrabold text-label text-cocoa">{label}</Text>
      {rows.map((row) => (
        <View key={row.id} className="flex-row items-center gap-3" testID={`${testID}-${row.id}`}>
          <View className="w-10 items-center">{ICON_BY_TITLE[row.id]}</View>
          <View className="flex-1 gap-0.5">
            <Text className="font-body-extrabold text-base text-ink">
              {row.name}
              <Text className="font-body text-cocoa">{row.reason}</Text>
            </Text>
            <Text className="font-display text-display-sm text-ink">{row.holders}</Text>
          </View>
        </View>
      ))}
    </View>
  </Card>
);
