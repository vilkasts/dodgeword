import { Fragment, type FC } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import type { PrankCardContent } from '@/hooks/use-prank-card';

type PrankCardProps = PrankCardContent & { testID: string };

/**
 * Пакость этого хода — одна карточка на экраны объясняющего и судьи: оба
 * должны видеть одно и то же, а судье буквы нужны, чтобы поймать нарушение.
 *
 * Подпись стоит над карточкой, как «ТЕМП» над рядом карточек темпа (правила
 * экрана 2, PLAN 6.31.2): один ритм «подпись → содержимое» у обоих блоков, а
 * не подпись то снаружи, то внутри.
 */
export const PrankCard: FC<PrankCardProps> = ({
  label,
  name,
  description,
  letters,
  lettersLabel,
  lettersJoin,
  testID,
}) => (
  <View className="gap-2">
    <Text className="font-body-extrabold text-label uppercase text-cocoa">{label}</Text>

    <Card testID={testID}>
      <View className="gap-1.5">
        <Text className="font-body-extrabold text-body-lg text-ink">{name}</Text>
        <Text className="font-body text-body-md text-cocoa">{description}</Text>

        {/* Буквы — строкой, а не плашками: плашка в 44 растягивала карточку.
            Заглавные — классом `uppercase`, как у ярлыков, а не `toUpperCase`
            в коде (CLAUDE.md); красный — «опасность на светлом». */}
        {letters.length > 0 && (
          <Text className="font-body-extrabold text-body-md text-ink" testID={`${testID}-letters`}>
            {lettersLabel}{' '}
            {letters.map((letter, index) => (
              <Fragment key={letter}>
                {index > 0 && lettersJoin}
                <Text className="uppercase text-tomato-deep">{letter}</Text>
              </Fragment>
            ))}
          </Text>
        )}
      </View>
    </Card>
  </View>
);
