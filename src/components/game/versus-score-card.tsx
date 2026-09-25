import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';

type VersusScoreCardProps = {
  firstName: string;
  secondName: string;
  /** «9 : 6» — цифры посередине. */
  value: string;
  testID: string;
};

/**
 * Счёт партии «команда — цифры — команда» (вход в финал, итог партии, пауза, блиц):
 * раскладка исходного борда Final на оранжевой наклонной карточке, как счёт на
 * экране паузы (решено с пользователем 2026-09-25). Наклон — постоянный класс
 * Card, после монтирования не меняется. Названия полные (DESIGN.md) и
 * переносятся в две строки узкой колонкой — резать строку по пробелу в коде
 * нельзя: порядок слов задаёт шаблон языка (ARCHITECTURE §3.1).
 */
export const VersusScoreCard: FC<VersusScoreCardProps> = ({
  firstName,
  secondName,
  value,
  testID,
}) => (
  <Card testID={testID} tilt="right" variant="accent">
    <View className="flex-row items-center gap-4">
      <Text
        className="flex-1 text-center font-body-extrabold text-body-lg text-ink"
        numberOfLines={2}
      >
        {firstName}
      </Text>
      <Text className="font-display text-display-lg text-ink">{value}</Text>
      <Text
        className="flex-1 text-center font-body-extrabold text-body-lg text-ink"
        numberOfLines={2}
      >
        {secondName}
      </Text>
    </View>
  </Card>
);
