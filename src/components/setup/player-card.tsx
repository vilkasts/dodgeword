import type { FC } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { DragHandleIcon } from '@/components/ui/drag-handle-icon';
import { UndoIcon } from '@/components/ui/undo-icon';

type PlayerCardProps = {
  number: number;
  name: string;
  /** Подпись под именем: как имя попало в карточку или как его сменить. */
  hint: string;
  /** Имя правится прямо в карточке: отдельный экран ради одного слова избыточен. */
  isEditing: boolean;
  /** Кнопка возврата появляется только у имени, вписанного вручную. */
  canReset: boolean;
  resetLabel: string;
  onPressName: () => void;
  /** Ввод закончен — любым способом: «готово», касание мимо поля, другая карточка. */
  onSubmitName: (text: string) => void;
  onReset: () => void;
  testID: string;
  nameTestID: string;
  resetTestID: string;
  handleTestID: string;
};

const NUMBER_SIGN = '№';
const UNDO_SIZE = 20;

/** Карточка игрока (§4 п.2): номер неизменен, меняется только имя. */
export const PlayerCard: FC<PlayerCardProps> = ({
  number,
  name,
  hint,
  isEditing,
  canReset,
  resetLabel,
  onPressName,
  onSubmitName,
  onReset,
  testID,
  nameTestID,
  resetTestID,
  handleTestID,
}) => (
  <Card testID={testID}>
    <View className="flex-row items-center gap-3.5">
      {/* «≡» — подсказка, что карточку тянут долгим нажатием, как поля мин;
          ручкой он не служит, тянется вся карточка. */}
      <View className="shrink-0" testID={handleTestID}>
        <DragHandleIcon />
      </View>

      <View className="h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink">
        <Text className="font-display text-body-lg text-butter">
          {NUMBER_SIGN}
          {number}
        </Text>
      </View>

      {isEditing ? (
        <View className="flex-1 gap-px">
          {/* Поле неуправляемое, сохраняется текст из события конца ввода
              (6.26.1): черновик в состоянии React отставал — клавиатура Android
              дописывает набираемое слово, когда фокус уже ушёл, и сохранялось
              начальное имя. Текст самого поля от порядка событий не зависит.
              «Готово» тоже снимает фокус, поэтому путь сохранения один. */}
          <TextInput
            autoFocus
            className="font-body-extrabold text-body-lg text-ink"
            defaultValue={name}
            testID={`${nameTestID}-input`}
            onEndEditing={(event) => onSubmitName(event.nativeEvent.text)}
          />
          <Text className="font-body text-body-sm text-cocoa">{hint}</Text>
        </View>
      ) : (
        // Зона касания — вся середина карточки, от номера до кнопки возврата,
        // и обе строки целиком: попасть пальцем точно по слову не всегда
        // получается с первого раза, а промах здесь ничего не даёт.
        <Pressable
          accessibilityRole="button"
          className="min-h-11 flex-1 justify-center gap-px"
          testID={nameTestID}
          onPress={onPressName}
        >
          <Text className="font-body-extrabold text-body-lg text-ink">{name}</Text>
          <Text className="font-body text-body-sm text-cocoa">{hint}</Text>
        </Pressable>
      )}

      {canReset && (
        <View className="relative h-11 w-11 shrink-0">
          <View className="pointer-events-none absolute inset-0 translate-x-0.5 translate-y-0.5 rounded-btn-sm bg-ink" />
          <Pressable
            accessibilityLabel={resetLabel}
            accessibilityRole="button"
            className="h-11 w-11 items-center justify-center rounded-btn-sm border-2 border-ink bg-butter"
            testID={resetTestID}
            onPress={onReset}
          >
            <UndoIcon size={UNDO_SIZE} />
          </Pressable>
        </View>
      )}
    </View>
  </Card>
);
