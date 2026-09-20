import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';

type EveningScoreCardProps = {
  label: string;
  firstName: string;
  secondName: string;
  firstWins: number;
  secondWins: number;
  testID: string;
};

type ScoreRowProps = { name: string; wins: number; testID: string };

const ScoreRow: FC<ScoreRowProps> = ({ name, wins, testID }) => (
  <View className="flex-row items-baseline justify-between gap-3">
    <Text className="flex-1 font-body-extrabold text-base text-ink">{name}</Text>
    <Text className="font-display text-display-md text-ink" testID={testID}>
      {wins}
    </Text>
  </View>
);

/**
 * EVENING-01: счёт побед за вечер (§14).
 *
 * Строкой на команду, а не «Киты 2 : 1 Совы»: названия показываются целиком
 * (с прилагательным), и в одну строку два полных имени со счётом не влезают.
 */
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
      <View className="gap-1" testID={`${testID}-value`}>
        <ScoreRow name={firstName} testID={`${testID}-first`} wins={firstWins} />
        <ScoreRow name={secondName} testID={`${testID}-second`} wins={secondWins} />
      </View>
    </View>
  </Card>
);
