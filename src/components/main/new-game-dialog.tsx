import type { FC } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ModalCard } from '@/components/ui/modal-card';

type NewGameDialogProps = {
  title: string;
  note: string;
  /** «Те же команды» — вечер продолжается, подготовка с режима (правила 1.36). */
  sameTeamsLabel: string;
  /** «Новые команды» — вечер сброшен, сразу барабаны названий (правила 1.38). */
  newTeamsLabel: string;
  closeLabel: string;
  onSameTeams: () => void;
  onNewTeams: () => void;
  onClose: () => void;
};

/**
 * «Новая игра» в идущем вечере (§14, правила 1.38, EVENING-02/04, LAUNCH-04).
 * Ответов два, и оба настоящие, поэтому это не `ConfirmDialog`: продолжить
 * вечер — главная кнопка, безопасный выбор, а сброс вечера — ниже и в тоне
 * опасности, как «Завершить партию» в окне выхода. Отказ — крестик.
 */
export const NewGameDialog: FC<NewGameDialogProps> = ({
  title,
  note,
  sameTeamsLabel,
  newTeamsLabel,
  closeLabel,
  onSameTeams,
  onNewTeams,
  onClose,
}) => (
  <ModalCard closeLabel={closeLabel} testID="main.new-game-dialog" onClose={onClose}>
    {/* Отступ справа — под крестик, как в ConfirmDialog. */}
    <View className="gap-2 pr-12">
      <Text className="font-display text-display-sm text-ink">{title}</Text>
      <Text className="font-body text-body-md text-cocoa">{note}</Text>
    </View>

    <View className="gap-2">
      <Button
        label={sameTeamsLabel}
        testID="main.new-game-dialog-same-teams"
        onPress={onSameTeams}
      />
      <Button
        label={newTeamsLabel}
        testID="main.new-game-dialog-new-teams"
        variant="danger"
        onPress={onNewTeams}
      />
    </View>
  </ModalCard>
);
