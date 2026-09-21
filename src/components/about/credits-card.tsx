import type { FC } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';

/** Одна благодарность: что взяли, у кого и на каких условиях. */
export type Credit = {
  id: string;
  title: string;
  author: string;
  license: string;
  url: string;
  licenseUrl: string;
};

type CreditsCardProps = {
  /** Ярлык-капс над списком: «МУЗЫКА», «ШРИФТЫ». */
  label: string;
  /** Строка под ярлыком — чем этот список обязан автору. */
  note: string;
  credits: readonly Credit[];
  /** «автор: {{author}}» — падеж не нужен, имя всегда именительное (§4). */
  authorLabel: (author: string) => string;
  testID: string;
};

/**
 * Карточка благодарностей (пункт плана 9.5).
 *
 * Названия, авторы и лицензии приходят данными из `assets/credits.json`, а не
 * из локалей: это имена и ссылки, они одинаковы на всех языках, и список в
 * настройках обязан совпадать с тем, что реально лежит в сборке. Переводится
 * только обрамление.
 *
 * Название ведёт к автору, строка лицензии — на её текст: CC BY требует назвать
 * автора, источник и лицензию, а ссылка избавляет игрока от переписывания
 * адреса руками.
 */
export const CreditsCard: FC<CreditsCardProps> = ({
  label,
  note,
  credits,
  authorLabel,
  testID,
}) => (
  <Card testID={testID}>
    <View className="gap-3">
      <View className="gap-1">
        <Text className="font-body-extrabold text-label uppercase text-cocoa">{label}</Text>
        <Text className="font-body text-body-sm text-cocoa">{note}</Text>
      </View>

      {credits.map((credit) => (
        <View className="gap-0.5" key={credit.id} testID={`about.credit-${credit.id}`}>
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL(credit.url).catch(() => undefined)}
          >
            <Text className="font-body-extrabold text-body-md text-ink">{credit.title}</Text>
          </Pressable>
          <Text className="font-body text-body-sm text-cocoa">{authorLabel(credit.author)}</Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL(credit.licenseUrl).catch(() => undefined)}
          >
            <Text className="font-body-bold text-body-sm text-cocoa underline">
              {credit.license}
            </Text>
          </Pressable>
        </View>
      ))}
    </View>
  </Card>
);
