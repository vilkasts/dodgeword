import type { FC } from 'react';

import { ArrowLeftIcon } from './arrow-left-icon';
import { IconButton } from './icon-button';

type BackButtonProps = {
  /** Только для голосового доступа: на кнопке одна стрелка без подписи. */
  accessibilityLabel: string;
  onPress: () => void;
  testID: string;
};

const ICON_SIZE = 22;

/**
 * Наклейка-стрелка: возврат на шаг назад. Общая для всех экранов подготовки —
 * возврат нужен на каждом шаге, а сама кнопка ничего не знает о шагах.
 */
export const BackButton: FC<BackButtonProps> = ({ accessibilityLabel, onPress, testID }) => (
  <IconButton
    accessibilityLabel={accessibilityLabel}
    icon={<ArrowLeftIcon size={ICON_SIZE} />}
    testID={testID}
    onPress={onPress}
  />
);
