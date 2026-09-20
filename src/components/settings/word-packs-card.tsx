import type { FC } from 'react';
import { Fragment } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { LockIcon } from '@/components/ui/lock-icon';

/** Строка набора: всё уже посчитано выше, компонент только рисует. */
export type WordPackRow = {
  id: string;
  name: string;
  /** «сыграно 128 из 400»; у закрытого набора вместо этого — приглашение. */
  note: string;
  isLocked: boolean;
};

type WordPacksCardProps = {
  label: string;
  packs: readonly WordPackRow[];
  resetLabel: string;
  /** Нажали на закрытый набор — экран показывает предложение дополнения. */
  onLockedPress: (packId: string) => void;
  onReset: (packId: string) => void;
};

const LOCK_SIZE = 16;

/**
 * Наборы слов на экране настроек (§14): сколько слов уже сыграно и кнопка
 * сброса. Закрытый набор (§14.1) не сбрасывают — сбрасывать в нём нечего,
 * пока он не куплен, поэтому вместо кнопки у него приглашение.
 */
export const WordPacksCard: FC<WordPacksCardProps> = ({
  label,
  packs,
  resetLabel,
  onLockedPress,
  onReset,
}) => (
  <Card testID="settings.packs-card">
    <View className="gap-2.5">
      <Text className="font-body-extrabold text-label uppercase text-cocoa">{label}</Text>

      {packs.map((pack, index) => (
        <Fragment key={pack.id}>
          {/* Разделитель между наборами, а не под каждым: под последним он
              смотрелся бы обрывом карточки. */}
          {index > 0 && <View className="h-px bg-peach" />}

          {pack.isLocked ? (
            <Pressable
              accessibilityRole="button"
              className="min-h-11 flex-row items-center justify-between gap-3"
              testID={`settings.pack-${pack.id}`}
              onPress={() => onLockedPress(pack.id)}
            >
              <View className="flex-1 gap-0.5">
                <View className="flex-row items-center gap-2">
                  <Text className="font-body-extrabold text-body-md text-sand">{pack.name}</Text>
                  <LockIcon size={LOCK_SIZE} />
                </View>
                <Text className="font-body text-body-sm text-sand">{pack.note}</Text>
              </View>
            </Pressable>
          ) : (
            <View className="min-h-11 flex-row items-center justify-between gap-3">
              <View className="flex-1 gap-0.5">
                <Text className="font-body-extrabold text-body-md text-ink">{pack.name}</Text>
                <Text className="font-body text-body-sm text-cocoa">{pack.note}</Text>
              </View>

              <Pressable
                accessibilityRole="button"
                className="min-h-11 justify-center rounded-btn-sm border-2 border-ink bg-card px-3.5"
                testID={`settings.btn-reset-pack-${pack.id}`}
                onPress={() => onReset(pack.id)}
              >
                <Text className="font-body-extrabold text-body-sm text-ink">{resetLabel}</Text>
              </Pressable>
            </View>
          )}
        </Fragment>
      ))}
    </View>
  </Card>
);
