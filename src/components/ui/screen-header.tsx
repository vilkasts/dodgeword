import type { FC, ReactNode } from 'react';
import { Text, View } from 'react-native';

type ScreenHeaderProps = {
  /** Ярлык-капс: «ШАГ 2 ИЗ 3» на подготовке, «РАУНД 1» в ходу. */
  label: string;
  title: string;
  titleTestID?: string;
  /** Строка под заголовком: есть только на экране названий («Как вас называть?»). */
  subtitle?: string;
  /** Кнопка слева: стрелка «назад» на подготовке, крестик в ходу. */
  action?: ReactNode;
  /** Правый край строки — чип баланса и прочее, что должно висеть сверху. */
  aside?: ReactNode;
};

/**
 * Шапка экрана: кнопка, ярлык шага и заголовок. Один и тот же блок на всех
 * экранах подготовки и хода — раньше он был скопирован в каждый из них.
 */
export const ScreenHeader: FC<ScreenHeaderProps> = ({
  label,
  title,
  titleTestID,
  subtitle,
  action,
  aside,
}) => (
  <View className="flex-row items-start gap-3">
    {action}

    <View className="flex-1 gap-1">
      <Text className="font-body-extrabold text-label text-cocoa">{label}</Text>
      <Text className="font-display text-display-md text-ink" testID={titleTestID}>
        {title}
      </Text>
      {subtitle !== undefined && <Text className="font-body text-base text-cocoa">{subtitle}</Text>}
    </View>

    {aside}
  </View>
);
