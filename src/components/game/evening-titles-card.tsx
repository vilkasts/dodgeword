import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import type { EveningTitleRow } from '@/hooks/use-evening-title-rows';

type EveningTitlesCardProps = {
  label: string;
  rows: readonly EveningTitleRow[];
  testID: string;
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
        <View key={row.id} className="gap-0.5" testID={`${testID}-${row.id}`}>
          <Text className="font-body-extrabold text-base text-ink">
            {row.name}
            <Text className="font-body text-cocoa">{row.reason}</Text>
          </Text>
          <Text className="font-display text-display-sm text-ink">{row.holders}</Text>
        </View>
      ))}
    </View>
  </Card>
);
