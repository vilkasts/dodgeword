import type { FC, ReactNode } from 'react';
import { Text, View } from 'react-native';
import { HapticPressable } from '@/components/ui/haptic-pressable';

type ButtonVariant = 'primary' | 'success' | 'secondary' | 'danger' | 'ghost';

type ButtonProps = {
  label: string;
  /** Иконка слева от подписи; без неё кнопка выглядит как прежде. */
  icon?: ReactNode;
  onPress: () => void;
  testID: string;
  variant?: ButtonVariant;
  isDisabled?: boolean;
  /** false — у нажатия свой отклик (`HapticPressable`), общий толчок его смазал бы. */
  hasHaptic?: boolean;
};

const geometryByVariant: Record<ButtonVariant, string> = {
  primary: 'h-14 rounded-btn',
  success: 'h-14 rounded-btn',
  secondary: 'h-14 rounded-btn',
  danger: 'h-14 rounded-btn',
  ghost: 'h-12 rounded-btn-sm',
};

const fillByVariant: Record<ButtonVariant, string> = {
  primary: 'border-ink bg-honey',
  success: 'border-ink bg-leaf',
  secondary: 'border-ink bg-card',
  // Необратимое (завершить партию): подложка опасности, а не томатная заливка —
  // рядом с главной кнопкой она не должна перекрикивать безопасный выбор.
  danger: 'border-ink bg-blast',
  ghost: 'border-sand',
};

const labelByVariant: Record<ButtonVariant, string> = {
  primary: 'text-base text-ink',
  success: 'text-base text-ink',
  secondary: 'text-base text-ink',
  danger: 'text-base text-tomato-deep',
  ghost: 'text-body-md text-cocoa',
};

const DISABLED_FILL = 'border-sand bg-butter';
const DISABLED_LABEL = 'text-base text-sand';

export const Button: FC<ButtonProps> = ({
  label,
  icon,
  onPress,
  testID,
  variant = 'primary',
  isDisabled = false,
  hasHaptic = true,
}) => {
  // Ghost по борду Style — плоский, без тени; недоступная кнопка тоже её теряет.
  const hasShadow = !isDisabled && variant !== 'ghost';

  return (
    <View className="relative">
      {hasShadow && (
        <View className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-btn bg-ink" />
      )}
      <HapticPressable
        accessibilityRole="button"
        className={`items-center justify-center border-2 px-4 ${geometryByVariant[variant]} ${isDisabled ? DISABLED_FILL : fillByVariant[variant]}`}
        disabled={isDisabled}
        hasHaptic={hasHaptic}
        testID={testID}
        onPress={onPress}
      >
        <View className="flex-row items-center gap-2">
          {icon}
          <Text
            className={`font-body-extrabold ${isDisabled ? DISABLED_LABEL : labelByVariant[variant]}`}
          >
            {label}
          </Text>
        </View>
      </HapticPressable>
    </View>
  );
};
