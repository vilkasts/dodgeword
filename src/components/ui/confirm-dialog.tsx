import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from './button';
import { ModalCard } from './modal-card';

type ConfirmDialogProps = {
  title: string;
  note: string;
  /** Подпись подтверждающей кнопки — глагол действия, а не «ОК». */
  confirmLabel: string;
  /** Подпись отказа: она же у крестика и у касания мимо карточки. */
  closeLabel: string;
  /**
   * Подпись **кнопки** отказа. Обычно её нет — отказ живёт в крестике
   * (DESIGN.md). Появляется там, где под окном идёт таймер: целиться в мелкий
   * крестик, пока горят секунды, дороже, чем нажать крупное «Нет».
   */
  declineLabel?: string;
  testID: string;
  onConfirm: () => void;
  onClose: () => void;
};

/**
 * Подтверждение необратимого действия. Заменяет системный `Alert`: тот рисуется
 * оформлением платформы и посреди «наклеек из настолки» выглядит чужим, а на
 * Android ещё и переставляет кнопки местами.
 *
 * Отказ отдельной кнопкой не оформлен — он крестиком и касанием мимо карточки:
 * так единственная кнопка внутри всегда означает «да, делаем». Исключение —
 * `declineLabel`: под окном судьи идёт таймер, и там отказ получает свою
 * кнопку (DESIGN.md «Модалка»).
 */
export const ConfirmDialog: FC<ConfirmDialogProps> = ({
  title,
  note,
  confirmLabel,
  closeLabel,
  declineLabel,
  testID,
  onConfirm,
  onClose,
}) => (
  <ModalCard closeLabel={closeLabel} testID={testID} onClose={onClose}>
    {/* Отступ справа — под крестик, иначе заголовок уезжает ему под ноги. */}
    <View className="gap-2 pr-12">
      <Text className="font-display text-display-sm text-ink">{title}</Text>
      <Text className="font-body text-body-md text-cocoa">{note}</Text>
    </View>

    <View className="gap-2">
      <Button label={confirmLabel} testID={`${testID}-confirm`} onPress={onConfirm} />

      {declineLabel !== undefined && (
        <Button
          label={declineLabel}
          testID={`${testID}-decline`}
          variant="secondary"
          onPress={onClose}
        />
      )}
    </View>
  </ModalCard>
);
