import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ModalCard } from '@/components/ui/modal-card';

type QuitGameDialogProps = {
  title: string;
  note: string;
  /** «Продолжим позже» — пауза и главный экран (правила 1.23). */
  laterLabel: string;
  /** «Завершить партию» — партия отбрасывается, вечер цел (QUIT-02). */
  confirmLabel: string;
  closeLabel: string;
  onLater: () => void;
  onConfirm: () => void;
  onClose: () => void;
};

/**
 * Окно выхода из партии (§14, правила 1.23, QUIT-01…07). Ответов два, и оба
 * настоящие, поэтому это не `ConfirmDialog` с одной кнопкой «да»: пауза —
 * главная кнопка, безопасный выбор, а необратимое завершение — ниже и в тоне
 * опасности. Отказ, как везде, — крестик и касание мимо.
 */
export const QuitGameDialog: FC<QuitGameDialogProps> = ({
  title,
  note,
  laterLabel,
  confirmLabel,
  closeLabel,
  onLater,
  onConfirm,
  onClose,
}) => (
  <ModalCard closeLabel={closeLabel} testID="quit-dialog" onClose={onClose}>
    {/* Отступ справа — под крестик, как в ConfirmDialog. */}
    <View className="gap-2 pr-12">
      <Text className="font-display text-display-sm text-ink">{title}</Text>
      <Text className="font-body text-body-md text-cocoa">{note}</Text>
    </View>

    <View className="gap-2">
      <Button label={laterLabel} testID="quit-dialog-later" onPress={onLater} />
      <Button
        label={confirmLabel}
        testID="quit-dialog-confirm"
        variant="danger"
        onPress={onConfirm}
      />
    </View>
  </ModalCard>
);
