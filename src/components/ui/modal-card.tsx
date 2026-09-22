import type { FC, ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { CloseButton } from './close-button';

type ModalCardProps = {
  children: ReactNode;
  /** Подпись крестика и касания мимо карточки — для голосового доступа. */
  closeLabel: string;
  testID: string;
  onClose: () => void;
  /**
   * false — окно закрывается только ответом: ни крестика, ни касания мимо, ни
   * аппаратной «назад». Для вопросов, где каждый ответ решает исход и молча
   * отмахнуться значило бы выбрать один из них случайно (DESIGN.md «Модалка»).
   */
  isDismissible?: boolean;
};

/** Android требует обработчик «назад» у Modal; у неотменяемого окна он пустой. */
const IGNORE_BACK = (): void => undefined;

/**
 * Оболочка модалки из DESIGN.md: настоящий `Modal` поверх всего (внутри
 * прокручиваемого экрана слой уехал бы вместе с содержимым), затемнение
 * `ink/40`, накренённая карточка `cream` с обводкой 3px и крестик 44×44.
 *
 * Маршрутом модалка быть не может: «назад» возвращал бы на неё же
 * (CLAUDE.md, «наложения — слои, не маршруты»).
 */
export const ModalCard: FC<ModalCardProps> = ({
  children,
  closeLabel,
  testID,
  onClose,
  isDismissible = true,
}) => (
  <Modal
    animationType="fade"
    transparent
    visible
    onRequestClose={isDismissible ? onClose : IGNORE_BACK}
  >
    <View className="flex-1 justify-center bg-ink/40 p-6" testID={testID}>
      {/* Касание мимо карточки закрывает — как и крестик. */}
      {isDismissible && (
        <Pressable
          accessibilityLabel={closeLabel}
          accessibilityRole="button"
          className="absolute inset-0"
          testID={`${testID}-backdrop`}
          onPress={onClose}
        />
      )}

      <View className="relative -rotate-1">
        <View className="absolute inset-0 translate-x-1 translate-y-1 rounded-card-lg bg-ink" />
        <View className="gap-3 rounded-card-lg border-3 border-ink bg-cream px-5 py-4">
          {children}
        </View>

        {isDismissible && (
          <View className="absolute right-3 top-3">
            <CloseButton
              accessibilityLabel={closeLabel}
              testID={`${testID}-close`}
              onPress={onClose}
            />
          </View>
        )}
      </View>
    </View>
  </Modal>
);
