import type { FC } from 'react';

import { CloseIcon } from './close-icon';
import { IconButton } from './icon-button';

type CloseButtonProps = {
  /** Только для голосового доступа: на кнопке один крестик без подписи. */
  accessibilityLabel: string;
  onPress: () => void;
  testID: string;
};

const ICON_SIZE = 22;

/**
 * Крестик-наклейка — та же графика, что у крестика модалки.
 *
 * Стрелка и крестик не взаимозаменяемы: стрелка обещает предыдущий шаг,
 * крестик — выход. В ходу предыдущего шага нет, поэтому там крестик.
 */
export const CloseButton: FC<CloseButtonProps> = ({ accessibilityLabel, onPress, testID }) => (
  <IconButton
    accessibilityLabel={accessibilityLabel}
    icon={<CloseIcon size={ICON_SIZE} />}
    testID={testID}
    onPress={onPress}
  />
);
