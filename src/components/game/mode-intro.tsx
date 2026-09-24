import type { FC } from 'react';
import { Text, View } from 'react-native';

import { AnswerPawIcon } from '@/components/ui/answer-paw-icon';
import { Button } from '@/components/ui/button';
import { ModalCard } from '@/components/ui/modal-card';

/** Та же лапка, что у кнопки «Мимо» (`answer-tracker.tsx`). */
const PAW_SIZE = 30;

type ModeIntroProps = {
  title: string;
  /** Короткие пункты: что в режиме иначе. Порядок — порядок чтения. */
  points: readonly string[];
  /** Сколько попыток на ход — столько лапок в примере. */
  answersPerTurn: number;
  startLabel: string;
  closeLabel: string;
  onStart: () => void;
};

/**
 * Окно-знакомство с HARDCORE (§5, правила 1.26, ROUND-06): вместо баннеров
 * «Новое в этом раунде» — одно окно перед первым ходом партии. Компания,
 * выбравшая хардкор, игру знает, поэтому всё сказано разом. Лапки под
 * пунктами — те же маркеры, что судья увидит у кнопки «Мимо».
 *
 * Крестик и касание мимо значат то же, что «Поехали»: окно ничего не решает,
 * оно только рассказывает.
 */
export const ModeIntro: FC<ModeIntroProps> = ({
  title,
  points,
  answersPerTurn,
  startLabel,
  closeLabel,
  onStart,
}) => (
  <ModalCard closeLabel={closeLabel} testID="round.hardcore-intro" onClose={onStart}>
    {/* Отступ справа — под крестик, иначе заголовок уезжает ему под ноги. */}
    <Text className="pr-12 font-display text-display-sm text-ink">{title}</Text>

    <View className="gap-2">
      {points.map((point) => (
        <View className="flex-row gap-2" key={point}>
          <Text className="font-body-extrabold text-body-md text-ink">•</Text>
          <Text className="flex-1 font-body text-body-md text-ink">{point}</Text>
        </View>
      ))}
    </View>

    <View className="flex-row justify-center gap-1">
      {Array.from({ length: answersPerTurn }, (_, index) => (
        <AnswerPawIcon isSpent={false} key={index} size={PAW_SIZE} />
      ))}
    </View>

    <Button label={startLabel} testID="round.hardcore-intro-start" onPress={onStart} />
  </ModalCard>
);
