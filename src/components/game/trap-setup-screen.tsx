import type { FC } from 'react';
import { Text, View } from 'react-native';

import { RevealGate } from '@/components/game/reveal-gate';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';

/** Поле ловушки: сырое значение и причина отказа, если она есть (§6). */
export type BombWordField = {
  value: string;
  errorText: string | null;
};

type TrapSetupScreenProps = {
  roundLabel: string;
  explainingLabel: string;
  balanceLabel: string;
  /** «СЛОВО КОМАНДЫ „КИТЫ“» — ярлык над загаданным словом. */
  wordLabel: string;
  targetWord: string;
  hint: string;
  fields: readonly BombWordField[];
  fieldPlaceholder: string;
  maxLength: number;
  /** «Пакость куплена: Три попытки» — null, если в магазине ничего не взяли. */
  curseLabel: string | null;
  nextLabel: string;
  /** Тексты шторки (§6, TRAP-08). */
  revealTitle: string;
  revealNote: string;
  revealButtonLabel: string;
  secretLabel: string;
  isRevealed: boolean;
  onChangeField: (index: number, value: string) => void;
  onReveal: () => void;
  onNext: () => void;
};

/**
 * Экран ловушек (§6 экран 1): телефон у ловушечной команды, слово скрыто
 * шторкой. Пустые поля допустимы — в ходу просто будет меньше ловушек
 * (TRAP-03), поэтому «Далее» активна всегда.
 */
export const TrapSetupScreen: FC<TrapSetupScreenProps> = ({
  roundLabel,
  explainingLabel,
  balanceLabel,
  wordLabel,
  targetWord,
  hint,
  fields,
  fieldPlaceholder,
  maxLength,
  curseLabel,
  nextLabel,
  revealTitle,
  revealNote,
  revealButtonLabel,
  secretLabel,
  isRevealed,
  onChangeField,
  onReveal,
  onNext,
}) => (
  <Screen isScrollable testID="trap-setup">
    <View className="flex-1 gap-3">
      <View className="flex-row flex-wrap items-center gap-2">
        <Chip label={roundLabel} testID="trap-setup.round" />
        <Chip label={explainingLabel} testID="trap-setup.explaining" />
        <View className="flex-1 items-end">
          <Chip label={balanceLabel} testID="trap-setup.balance" variant="accent" />
        </View>
      </View>

      <RevealGate
        buttonLabel={revealButtonLabel}
        isRevealed={isRevealed}
        note={revealNote}
        secretLabel={secretLabel}
        testID="trap-setup.reveal"
        title={revealTitle}
        onReveal={onReveal}
      >
        {() => (
          <View className="gap-3">
            <View className="gap-0.5">
              <Text className="font-body-extrabold text-label uppercase text-cocoa">
                {wordLabel}
              </Text>
              <Text className="font-display text-display-lg text-ink" testID="trap-setup.word">
                {targetWord}
              </Text>
              <Text className="font-body text-body-md text-cocoa">{hint}</Text>
            </View>

            <View className="gap-2">
              {fields.map((field, index) => (
                <Input
                  errorText={field.errorText ?? undefined}
                  key={index}
                  maxLength={maxLength}
                  placeholder={fieldPlaceholder}
                  prefix={String(index + 1)}
                  testID={`trap-setup.input-${index + 1}`}
                  value={field.value}
                  onChangeText={(value) => onChangeField(index, value)}
                />
              ))}
            </View>

            {curseLabel !== null && (
              <View className="flex-row">
                <Chip label={curseLabel} testID="trap-setup.curse-chip" variant="dark" />
              </View>
            )}

            <View className="flex-1" />

            <Button label={nextLabel} testID="trap-setup.btn-next" onPress={onNext} />
          </View>
        )}
      </RevealGate>
    </View>
  </Screen>
);
