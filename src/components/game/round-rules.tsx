import type { FC, ReactNode } from 'react';
import { Text, View } from 'react-native';

/**
 * Строка правил раунда: метка слева и сама мысль. Метка — узел, а не строка:
 * у «без жестов» это значок «Рук за спиной», у числа мин — мина, у цен — «×2».
 */
export type RoundRule = { key: string; mark: ReactNode; text: string };

type RoundRulesProps = {
  rules: readonly RoundRule[];
  testID?: string;
};

/** Правила раунда строками — вход в финал и старт блица выглядят одинаково. */
export const RoundRules: FC<RoundRulesProps> = ({ rules, testID }) => (
  <View className="gap-2" testID={testID}>
    {rules.map((rule) => (
      <View
        className="flex-row items-center gap-3 rounded-btn-sm border-2 border-ink bg-card px-3.5 py-2.5"
        key={rule.key}
      >
        <View className="w-8 items-center">{rule.mark}</View>
        <Text className="flex-1 font-body-bold text-body-md text-ink">{rule.text}</Text>
      </View>
    ))}
  </View>
);
