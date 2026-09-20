import type { FC } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';

type LetterPickerProps = {
  title: string;
  note: string;
  /** Буквы приходят из локали: алфавит — свойство языка, не кода (ARCHITECTURE §3.1). */
  letters: readonly string[];
  selected: readonly string[];
  confirmLabel: string;
  cancelLabel: string;
  isConfirmDisabled: boolean;
  testID: string;
  onToggle: (letter: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Выбор запретной буквы при покупке (§9, SHOP-05): букву называет
 * покупающая команда, и знать её объясняющему заранее нельзя — поэтому
 * выбор живёт здесь, на экране магазина, а не на экране объясняющего.
 */
export const LetterPicker: FC<LetterPickerProps> = ({
  title,
  note,
  letters,
  selected,
  confirmLabel,
  cancelLabel,
  isConfirmDisabled,
  testID,
  onToggle,
  onConfirm,
  onCancel,
}) => (
  <Modal animationType="fade" transparent visible onRequestClose={onCancel}>
    <View className="flex-1 justify-center bg-ink/40 p-6" testID={testID}>
      <View className="relative">
        <View className="absolute inset-0 translate-x-1 translate-y-1 rounded-card-lg bg-ink" />
        <View className="gap-3 rounded-card-lg border-3 border-ink bg-cream px-4 py-4">
          <Text className="font-display text-display-sm text-ink">{title}</Text>
          <Text className="font-body text-body-md text-cocoa">{note}</Text>

          <View className="flex-row flex-wrap justify-center gap-1.5">
            {letters.map((letter) =>
              // Выбранная буква — отдельный элемент: у неё другой фон и обводка,
              // а подменять классы у смонтированного элемента нельзя (CLAUDE.md).
              selected.includes(letter) ? (
                <Pressable
                  className="h-11 w-11 items-center justify-center rounded-btn-sm border-2 border-ink bg-honey"
                  key={`${letter}-on`}
                  testID={`${testID}-${letter}`}
                  onPress={() => onToggle(letter)}
                >
                  <Text className="font-body-extrabold text-base text-ink">{letter}</Text>
                </Pressable>
              ) : (
                <Pressable
                  className="h-11 w-11 items-center justify-center rounded-btn-sm border-2 border-sand bg-card"
                  key={`${letter}-off`}
                  testID={`${testID}-${letter}`}
                  onPress={() => onToggle(letter)}
                >
                  <Text className="font-body-bold text-base text-cocoa">{letter}</Text>
                </Pressable>
              ),
            )}
          </View>

          <Button
            isDisabled={isConfirmDisabled}
            label={confirmLabel}
            testID={`${testID}-confirm`}
            onPress={onConfirm}
          />
          <Button
            label={cancelLabel}
            testID={`${testID}-cancel`}
            variant="ghost"
            onPress={onCancel}
          />
        </View>
      </View>
    </View>
  </Modal>
);
