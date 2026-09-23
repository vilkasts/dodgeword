import type { FC } from 'react';
import { Text, View } from 'react-native';

import { RoundStepButton } from '@/components/ui/round-step-button';

type ExtraMineRowProps = {
  /** «Ещё мина · 1 очко». */
  title: string;
  /**
   * Строка под заголовком: пока ничего не взяли — что это даёт («+1 поле,
   * максимум 2»), потом — сколько лежит в корзине («В корзине: 1 из 2»).
   */
  status: string;
  /** Сколько полей докуплено в корзине (правила 1.20, SHOP-08). */
  count: number;
  /** Почему «+» не нажимается: лимит или нехватка очков; null — можно. */
  reason: string | null;
  canAdd: boolean;
  addLabel: string;
  removeLabel: string;
  onAdd: () => void;
  onRemove: () => void;
};

/**
 * Докупка поля мины (§9, SHOP-08): фиксированная опция экрана, не карта, —
 * поэтому и выглядит иначе: пунктирная рамка вместо «наклейки». Кнопки те же,
 * что на обороте карт пакостей, а между ними — счётчик, чтобы было видно,
 * сколько уже взяли.
 */
export const ExtraMineRow: FC<ExtraMineRowProps> = ({
  title,
  status,
  count,
  reason,
  canAdd,
  addLabel,
  removeLabel,
  onAdd,
  onRemove,
}) => (
  <View
    className={`flex-row items-center gap-3 rounded-btn-sm border-2 border-dashed px-4 py-3 ${
      count > 0 ? 'border-ink bg-cream' : 'border-sand bg-card'
    }`}
    testID="shop.extra-mine"
  >
    <View className="flex-1 gap-0.5">
      <Text className="font-body-extrabold text-body-md text-ink">{title}</Text>
      <Text className={`font-body text-body-sm ${count > 0 ? 'text-leaf-deep' : 'text-cocoa'}`}>
        {status}
      </Text>
      {/* Место под причину занято всегда: появляясь, строка двигала бы кнопки. */}
      <Text className="font-body-extrabold text-body-sm text-cocoa" numberOfLines={1}>
        {reason ?? ' '}
      </Text>
    </View>

    <View className="flex-row items-center gap-2">
      <RoundStepButton
        accessibilityLabel={removeLabel}
        isDisabled={count === 0}
        sign="minus"
        testID="shop.extra-mine-minus"
        onPress={onRemove}
      />
      <Text
        className="w-6 text-center font-display text-display-sm text-ink"
        testID="shop.extra-mine-count"
      >
        {count}
      </Text>
      <RoundStepButton
        accessibilityLabel={addLabel}
        isDisabled={!canAdd}
        sign="plus"
        testID="shop.extra-mine-plus"
        onPress={onAdd}
      />
    </View>
  </View>
);
