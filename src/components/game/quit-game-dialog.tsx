import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ModalCard } from '@/components/ui/modal-card';

type QuitGameDialogProps = {
  title: string;
  note: string;
  confirmLabel: string;
  closeLabel: string;
  onConfirm: () => void;
  onClose: () => void;
};

/**
 * Подтверждение выхода из партии (UI-решение, как LAUNCH-04): партия
 * отбрасывается целиком, а вечер и счёт побед остаются — §14 разрешает
 * терять только текущую партию.
 */
export const QuitGameDialog: FC<QuitGameDialogProps> = ({
  title,
  note,
  confirmLabel,
  closeLabel,
  onConfirm,
  onClose,
}) => (
  <ModalCard closeLabel={closeLabel} testID="quit-dialog" onClose={onClose}>
    <View className="gap-2 pr-12">
      <Text className="font-display text-display-sm text-ink">{title}</Text>
      <Text className="font-body text-body-md text-cocoa">{note}</Text>
    </View>

    <Button label={confirmLabel} testID="quit-dialog-confirm" onPress={onConfirm} />
  </ModalCard>
);
