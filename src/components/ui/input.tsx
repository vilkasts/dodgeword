import type { FC } from 'react';
import { Text, TextInput, View } from 'react-native';

type InputProps = {
  value: string;
  onChangeText: (value: string) => void;
  testID: string;
  placeholder?: string;
  errorText?: string;
  /** Жёсткий предел длины: правила (§6) не дают ввести больше (TRAP-07). */
  maxLength?: number;
  /** Номер поля слева — нумерация ловушек на экране A (макет TrapSetup). */
  prefix?: string;
};

// Состояния ошибки в макетах нет — цвет взят по семантике DESIGN.md:
// tomato = опасность, tomato-deep = текст опасности на светлом.
export const Input: FC<InputProps> = ({
  value,
  onChangeText,
  testID,
  placeholder,
  errorText,
  maxLength,
  prefix,
}) => {
  const hasError = errorText !== undefined;

  return (
    <View className="gap-1">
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
          onChangeText={onChangeText}
        />
      </View>
      {hasError && (
        <Text className="font-body-bold text-body-sm text-tomato-deep" testID={`${testID}-error`}>
          {errorText}
        </Text>
      )}
    </View>
  );
};
