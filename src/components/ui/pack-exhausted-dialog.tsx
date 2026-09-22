import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from './button';
import { ModalCard } from './modal-card';

type PackExhaustedDialogProps = {
  title: string;
  note: string;
  /** «Начать набор заново» — сброс использованных слов и сразу повтор действия. */
  resetLabel: string;
  /** «Открыть все наборы»; null — дополнение уже куплено, предлагать нечего. */
  unlockLabel: string | null;
  closeLabel: string;
  testID: string;
  onReset: () => void;
  onUnlock: () => void;
  onClose: () => void;
};

/**
 * Слова набора кончились (§14, WORDS-04): дальше партии идти не на чем.
 *
 * Это не подтверждение, а выбор из двух путей — поэтому здесь, в отличие от
 * `ConfirmDialog`, две кнопки: начать набор заново или открыть другие наборы.
 * Отказ по-прежнему живёт в крестике и касании мимо (DESIGN.md «Модалка»).
 */
export const PackExhaustedDialog: FC<PackExhaustedDialogProps> = ({
  title,
  note,
  resetLabel,
  unlockLabel,
  closeLabel,
  testID,
  onReset,
  onUnlock,
  onClose,
}) => (
  <ModalCard closeLabel={closeLabel} testID={testID} onClose={onClose}>
    {/* Отступ справа — под крестик, иначе заголовок уезжает ему под ноги. */}
    <View className="gap-2 pr-12">
      <Text className="font-display text-display-sm text-ink">{title}</Text>
      <Text className="font-body text-body-md text-cocoa">{note}</Text>
    </View>

    <Button label={resetLabel} testID={`${testID}-reset`} onPress={onReset} />

    {unlockLabel !== null && (
      <Button
        label={unlockLabel}
        testID={`${testID}-unlock`}
        variant="secondary"
        onPress={onUnlock}
      />
    )}
  </ModalCard>
);
