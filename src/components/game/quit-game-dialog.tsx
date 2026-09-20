import type { FC } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';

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
 *
 * Своей разметки у диалога нет, вся она в `ConfirmDialog`: этот файл живёт
 * ради имени и закреплённого `testID`, на который ссылаются сценарии.
 */
export const QuitGameDialog: FC<QuitGameDialogProps> = ({
  title,
  note,
  confirmLabel,
  closeLabel,
  onConfirm,
  onClose,
}) => (
  <ConfirmDialog
    closeLabel={closeLabel}
    confirmLabel={confirmLabel}
    note={note}
    testID="quit-dialog"
    title={title}
    onClose={onClose}
    onConfirm={onConfirm}
  />
);
