import type { FC } from 'react';
import { View } from 'react-native';

import { AnswerPawIcon } from '@/components/ui/answer-paw-icon';
import { Button } from '@/components/ui/button';
import { CloseIcon } from '@/components/ui/close-icon';

type AnswerTrackerProps = {
  /** Сколько неверных ответов уже отмечено (`wrongAnswers`). */
  used: number;
  /** Сколько их на ход (`answersPerTurn`). */
  total: number;
  missLabel: string;
  /** «Ответов в запасе: 3 из 5» — для голосового доступа к лапкам. */
  leftLabel: string;
  onMiss: () => void;
};

const MISS_ICON_SIZE = 18;
/**
 * Лапка 30: блок «три сверху, две снизу» выходит 98 × 56 — ровно высотой с
 * кнопку «Мимо» (h-14): 30 + 30 − 4 нахлёста рядов (`-mt-1`) = 56.
 */
const PAW_SIZE = 30;
/** Верхний ряд длиннее: при нечётном числе в нём на одну лапку больше. */
const TOP_ROW_SHARE = 0.5;

/**
 * Попытки судьи в HARDCORE (§6 экран 3, правила 1.25–1.26, JUDGE-09/10):
 * слева «Мимо», справа лапки «олимпийскими кольцами» — три сверху, две снизу
 * в промежутках. Сгорают по порядку чтения: сперва верхний ряд, потом нижний.
 * Ряд стоит отдельно над «Угадали!», и «Мимо» белая: промах между двумя
 * кнопками стоит хода.
 *
 * Отмены нет (правила 1.26): случайный «Мимо» стоит попытки — цена режима.
 */
export const AnswerTracker: FC<AnswerTrackerProps> = ({
  used,
  total,
  missLabel,
  leftLabel,
  onMiss,
}) => {
  const topCount = Math.ceil(total * TOP_ROW_SHARE);
  const paw = (index: number) => (
    <AnswerPawIcon isSpent={index < used} key={index} size={PAW_SIZE} />
  );
  const indices = Array.from({ length: total }, (_, index) => index);

  return (
    <View className="flex-row items-center gap-3">
      <View className="flex-1">
        <Button
          // Свой отклик — двойная «ошибка» (judge-step): общий толчок кнопки лишний.
          hasHaptic={false}
          icon={<CloseIcon size={MISS_ICON_SIZE} />}
          label={missLabel}
          testID="judge.btn-wrong-answer"
          variant="secondary"
          onPress={onMiss}
        />
      </View>

      <View
        accessibilityLabel={leftLabel}
        accessible
        className="items-center"
        testID="judge.answers-left"
      >
        <View className="flex-row gap-1">{indices.slice(0, topCount).map(paw)}</View>
        <View className="-mt-1 flex-row gap-1">{indices.slice(topCount).map(paw)}</View>
      </View>
    </View>
  );
};
