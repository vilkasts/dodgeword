import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';

type EveningScoreCardProps = {
  label: string;
  /** Короткая форма названия — в счёте она короткая (DESIGN.md). */
  firstName: string;
  secondName: string;
  firstWins: number;
  secondWins: number;
  testID: string;
};

/** EVENING-01: счёт побед за вечер (§14). */
export const EveningScoreCard: FC<EveningScoreCardProps> = ({
  label,
  firstName,
  secondName,
  firstWins,
  secondWins,
  testID,
}) => (
  <Card testID={testID}>
    <View className="gap-2">
      <Text className="font-body-extrabold text-label text-cocoa">{label}</Text>
      <View className="flex-row items-baseline justify-between">
        <Text className="font-body-extrabold text-base text-ink">{firstName}</Text>
        <Text className="font-display text-display-md text-ink" testID={`${testID}-value`}>
          {firstWins} : {secondWins}
        </Text>
        <Text className="font-body-extrabold text-base text-ink">{secondName}</Text>
      </View>
    </View>
  </Card>
);
