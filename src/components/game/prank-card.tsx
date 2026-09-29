import { Fragment, type FC } from 'react';
import { Text, View } from 'react-native';

import { PrankIcon } from '@/components/game/prank-icon';
import { Card } from '@/components/ui/card';
import type { PrankCardContent } from '@/hooks/use-prank-card';

// Значок голый, без плашки: как на карте в магазине (там 32), но здесь места больше.
const ICON_SIZE = 40;

type PrankCardProps = PrankCardContent & { testID: string };

/**
 * Пакость этого хода — одна карточка на экраны объясняющего и судьи: оба
 * должны видеть одно и то же, а судье буквы нужны, чтобы поймать нарушение.
 *
 * Слева значок пакости, справа название, описание и буквы — карта из магазина,
 * какой её видели при покупке (PLAN 6.31.3).
 *
 * Подпись стоит над карточкой, как «ТЕМП» над рядом карточек темпа (правила
 * экрана 2, PLAN 6.31.2): один ритм «подпись → содержимое» у обоих блоков, а
 * не подпись то снаружи, то внутри.
 */
export const PrankCard: FC<PrankCardProps> = ({
  id,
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
      {/* Значок по центру высоты текста: с буквами текст выше, но по центру
          карточка всё равно выглядит ровно. */}
      <View className="flex-row items-center gap-3">
        <PrankIcon id={id} size={ICON_SIZE} />

        <View className="flex-1 gap-1.5">
          <Text className="font-body-extrabold text-body-lg text-ink">{name}</Text>
          <Text className="font-body text-body-md text-cocoa">{description}</Text>

          {/* Буквы — строкой, а не плашками: плашка в 44 растягивала карточку.
              Заглавные — классом `uppercase`, как у ярлыков, а не `toUpperCase`
              в коде (CLAUDE.md); красный — «опасность на светлом». */}
          {letters.length > 0 && (
            <Text
              className="font-body-extrabold text-body-md text-ink"
              testID={`${testID}-letters`}
            >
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
      </View>
    </Card>
  </View>
);
