import type { FC } from 'react';
import { Text, TextInput, View } from 'react-native';

type InputProps = {
  value: string;
  onChangeText: (value: string) => void;
  testID: string;
  placeholder?: string;
  /** Короткая причина отказа — она встаёт в самой строке, справа. */
  errorText?: string;
  /** Жёсткий предел длины: правила (§6) не дают ввести больше (TRAP-07). */
  maxLength?: number;
  /** Номер поля слева — нумерация ловушек на экране A (макет TrapSetup). */
  prefix?: string;
  /** Поле потеряло фокус: экран решает, пора ли показывать ошибку. */
  onBlur?: () => void;
};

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
  maxLength,
  prefix,
  onBlur,
}) => {
  const hasError = errorText !== undefined;

  return (
    <View
      className={`h-11.5 flex-row items-center gap-2.5 rounded-input border-2 bg-card px-3.5 ${
        hasError ? 'border-tomato' : 'border-ink'
      }`}
    >
      {prefix !== undefined && (
        <Text className="font-body-extrabold text-body-sm text-tomato-deep">{prefix}</Text>
      )}
      <TextInput
        className="flex-1 font-body-bold text-body-md text-ink"
        maxLength={maxLength}
        placeholder={placeholder}
        testID={testID}
        value={value}
        onBlur={onBlur}
        onChangeText={onChangeText}
      />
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
