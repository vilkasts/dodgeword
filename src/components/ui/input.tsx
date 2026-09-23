import type { FC, ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

type InputProps = {
  value: string;
  onChangeText: (value: string) => void;
  testID: string;
  placeholder?: string;
  /** Короткая причина отказа — она встаёт в самой строке, справа. */
  errorText?: string;
  /** Справа, когда ошибки нет: у мины — «Взведена!» со значком. Ошибка важнее. */
  trailing?: ReactNode;
  /** Жёсткий предел длины: правила (§6) не дают ввести больше (MINE-07). */
  maxLength?: number;
  /** Значок перед номером — «≡» у полей, которые можно переставлять (правила 1.22). */
  leading?: ReactNode;
  /** Номер поля слева — нумерация мин на экране A (макет MineSetup). */
  prefix?: string;
  /** Поле потеряло фокус: экран решает, пора ли показывать ошибку. */
  onBlur?: () => void;
  /**
   * false — строка в покое: вместо поля ввода текст, касание по нему зовёт
   * `onStartEdit`, и экран включает ввод. Так строку можно тянуть долгим
   * нажатием (правила 1.22): под жестом лежит текст, а не поле, — поле само
   * глотает отпускание пальца, и жест отнимал бы у него фокус. По умолчанию
   * поле всегда в режиме ввода.
   */
  isEditing?: boolean;
  onStartEdit?: () => void;
};

/** Шрифт одинаков у поля и у текста в покое: переход в ввод не сдвигает строку. */
const VALUE_FONT = 'font-body-bold text-body-md';

/**
 * Поле-«наклейка». Ошибка живёт **внутри** строки, а не под ней: строкой ниже
 * она сдвигала бы весь список полей при первом же отказе, и палец промахивался
 * бы мимо соседнего поля.
 *
 * Состояния ошибки в макетах нет — цвет взят по семантике DESIGN.md:
 * tomato = опасность, tomato-deep = текст опасности на светлом.
 */
export const Input: FC<InputProps> = ({
  value,
  onChangeText,
  testID,
  placeholder,
  errorText,
  trailing,
  maxLength,
  leading,
  prefix,
  onBlur,
  isEditing = true,
  onStartEdit,
}) => {
  const hasError = errorText !== undefined;

  return (
    <View
      className={`h-11.5 flex-row items-center gap-2.5 rounded-input border-2 bg-card px-3.5 ${
        hasError ? 'border-tomato' : 'border-ink'
      }`}
    >
      {leading}
      {prefix !== undefined && (
        <Text className="font-body-extrabold text-body-sm text-tomato-deep">{prefix}</Text>
      )}
      {isEditing ? (
        <TextInput
          // Поле появляется по касанию строки — клавиатура открывается сразу.
          autoFocus={onStartEdit !== undefined}
          className={`flex-1 ${VALUE_FONT} text-ink`}
          maxLength={maxLength}
          placeholder={placeholder}
          testID={testID}
          value={value}
          onBlur={onBlur}
          onChangeText={onChangeText}
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          className="h-full flex-1 justify-center"
          testID={testID}
          onPress={onStartEdit}
        >
          <Text
            className={`${VALUE_FONT} ${value === '' ? 'text-sand' : 'text-ink'}`}
            numberOfLines={1}
          >
            {value === '' ? placeholder : value}
          </Text>
        </Pressable>
      )}
      {!hasError && trailing}
      {hasError && (
        <Text
          className="font-body-bold text-body-sm text-tomato-deep"
          numberOfLines={1}
          testID={`${testID}-error`}
        >
          {errorText}
        </Text>
      )}
    </View>
  );
};
