import type { FC } from 'react';
import { Text, TextInput, View } from 'react-native';

type InputProps = {
  value: string;
  onChangeText: (value: string) => void;
  testID: string;
  placeholder?: string;
  errorText?: string;
};

// Состояния ошибки в макетах нет — цвет взят по семантике DESIGN.md:
// tomato = опасность, tomato-deep = текст опасности на светлом.
export const Input: FC<InputProps> = ({ value, onChangeText, testID, placeholder, errorText }) => {
  const hasError = errorText !== undefined;

  return (
    <View className="gap-1">
      <TextInput
        className={`h-11.5 rounded-input border-2 bg-card px-3.5 font-body-bold text-body-md text-ink ${
          hasError ? 'border-tomato' : 'border-ink'
        }`}
        placeholder={placeholder}
        testID={testID}
        value={value}
        onChangeText={onChangeText}
      />
      {hasError && (
        <Text className="font-body-bold text-body-sm text-tomato-deep" testID={`${testID}-error`}>
          {errorText}
        </Text>
      )}
    </View>
  );
};
