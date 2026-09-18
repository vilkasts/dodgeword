import type { FC } from 'react';
import { Pressable, Text, View } from 'react-native';

type StepperProps = {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  testID: string;
};

const MINUS_SIGN = '−';
const PLUS_SIGN = '+';
const STEP = 1;

type StepButtonProps = {
  label: string;
  isDisabled: boolean;
  onPress: () => void;
  testID: string;
};

const StepButton: FC<StepButtonProps> = ({ label, isDisabled, onPress, testID }) => (
  <View className="relative">
    {!isDisabled && (
      <View className="pointer-events-none absolute inset-0 translate-x-0.5 translate-y-0.5 rounded-full bg-ink" />
    )}
    <Pressable
      accessibilityRole="button"
      className={`h-11 w-11 items-center justify-center rounded-full border-2 ${
        isDisabled ? 'border-sand bg-butter' : 'border-ink bg-card'
      }`}
      disabled={isDisabled}
      testID={testID}
      onPress={onPress}
    >
      <Text
        className={`font-body-extrabold text-display-sm ${isDisabled ? 'text-sand' : 'text-ink'}`}
      >
        {label}
      </Text>
    </Pressable>
  </View>
);

export const Stepper: FC<StepperProps> = ({ value, min, max, onChange, testID }) => (
  <View className="flex-row items-center gap-3.5">
    <StepButton
      isDisabled={value <= min}
      label={MINUS_SIGN}
      testID={`${testID}-minus`}
      onPress={() => onChange(value - STEP)}
    />
    <Text className="min-w-8 text-center font-display text-display-md text-ink" testID={testID}>
      {value}
    </Text>
    <StepButton
      isDisabled={value >= max}
      label={PLUS_SIGN}
      testID={`${testID}-plus`}
      onPress={() => onChange(value + STEP)}
    />
  </View>
);
