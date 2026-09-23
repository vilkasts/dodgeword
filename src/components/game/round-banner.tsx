import type { FC } from 'react';
import { Modal, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { MascotCat } from '@/components/ui/mascot-cat';

type RoundBannerProps = {
  /** «Раунд 3» — ярлык над заголовком. */
  roundLabel: string;
  title: string;
  /** Что именно открылось: название слоя правил (§5). */
  unlockTitle: string;
  unlockNote: string;
  startLabel: string;
  testID: string;
  onStart: () => void;
};

/** Мудрый кот в очках над ярлыком раунда: он и есть «промежуточный экран с правилами». */
const CAT_SIZE = 100;

/**
 * Подсказка «Новое в этом раунде» (§5, ROUND-01): правила раскрываются по
 * одному слою за раунд, и перед первым ходом раунда 2–5 игроки узнают, что
 * прибавилось. В раунде 1 показывать нечего — баннера нет.
 *
 * Модалка, а не маршрут: «назад» возвращала бы к уже прочитанной подсказке
 * (CLAUDE.md, «наложения — слои, не маршруты»).
 */
export const RoundBanner: FC<RoundBannerProps> = ({
  roundLabel,
  title,
  unlockTitle,
  unlockNote,
  startLabel,
  testID,
  onStart,
}) => (
  <Modal animationType="fade" transparent visible onRequestClose={onStart}>
    <View className="flex-1 justify-center bg-ink/40 p-6" testID={testID}>
      <View className="relative rotate-1">
        <View className="absolute inset-0 translate-x-1 translate-y-1 rounded-card-lg bg-ink" />
        <View className="items-center gap-3 rounded-card-lg border-3 border-ink bg-cream px-5 py-6">
          <MascotCat emotion="wise" size={CAT_SIZE} testID={`${testID}-cat`} />
          <Chip label={roundLabel} testID={`${testID}-round`} variant="accent" />

          <Text className="text-center font-body-extrabold text-body-lg text-cocoa">{title}</Text>
          <Text className="text-center font-display text-display-md text-ink">{unlockTitle}</Text>
          <Text className="text-center font-body text-body-md text-cocoa">{unlockNote}</Text>

          <View className="w-full pt-1">
            <Button label={startLabel} testID={`${testID}-start`} onPress={onStart} />
          </View>
        </View>
      </View>
    </View>
  </Modal>
);
