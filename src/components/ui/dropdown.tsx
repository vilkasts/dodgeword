import { type FC, type ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { CheckIcon } from './check-icon';
import { ChevronIcon } from './chevron-icon';
import { LockIcon } from './lock-icon';

export type DropdownOption = {
  id: string;
  label: string;
  /** Значок слева от подписи — флажок языка; без него строка как прежде. */
  icon?: ReactNode;
  /** Закрыто до покупки (§14.1): выбрать нельзя, нажатие зовёт предложение. */
  isLocked?: boolean;
};

type DropdownProps = {
  /** Ярлык-капс над значением: «СЛОЖНОСТЬ СЛОВ», «ТЕМАТИКА». */
  label: string;
  options: readonly DropdownOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  /** Нажали на закрытый пункт — экран показывает предложение дополнения. */
  onLockedPress: (id: string) => void;
  testID: string;
};

const CHEVRON_SIZE = 20;
const CHECK_SIZE = 20;
const LOCK_SIZE = 20;

/**
 * Выпадающий список внутри карточки: закрытый — одна строка, открытый
 * разворачивается под ней.
 *
 * Своей обводки и тени у списка нет: рамка одна — у карточки, в которой он
 * лежит, иначе наклейка в наклейке дробит экран. Раскрывается он **внутри**
 * карточки, а не всплывающим слоем: слой внутри прокрутки пришлось бы
 * позиционировать по замерам, а вариантов здесь единицы.
 */
export const Dropdown: FC<DropdownProps> = ({
  label,
  options,
  selectedId,
  onSelect,
  onLockedPress,
  testID,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const selected = options.find((option) => option.id === selectedId);

  return (
    <View className="gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        className="min-h-11 flex-row items-center justify-between py-1"
        testID={testID}
        onPress={() => setIsOpen((current) => !current)}
      >
        <View className="gap-0.5">
          <Text className="font-body-extrabold text-label text-cocoa">{label}</Text>
          <View className="flex-row items-center gap-2.5">
            {selected?.icon}
            <Text className="font-display text-body-lg text-ink" testID={`${testID}-value`}>
              {selected?.label ?? ''}
            </Text>
          </View>
        </View>

        {/*
          Закрытый — стрелка вправо, открытый — повёрнутая вниз. Это два
          разных элемента с постоянными классами, а не один с меняющимся:
          менять класс-трансформацию у живого элемента нельзя (nativewind#1536).
        */}
        {isOpen ? (
          <View className="rotate-90" key="open">
            <ChevronIcon size={CHEVRON_SIZE} />
          </View>
        ) : (
          <View key="closed">
            <ChevronIcon size={CHEVRON_SIZE} />
          </View>
        )}
      </Pressable>

      {isOpen && (
        <View className="gap-1 rounded-btn-sm bg-cream p-1.5">
          {options.map((option) => {
            const isSelected = option.id === selectedId;
            const isLocked = option.isLocked === true;

            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ disabled: isLocked, selected: isSelected }}
                className={rowClass(isSelected, isLocked)}
                key={`${option.id}-${isSelected ? 'on' : 'off'}`}
                testID={`${testID}-${option.id}`}
                onPress={() => {
                  if (isLocked) {
                    onLockedPress(option.id);

                    return;
                  }

                  // Закрывается и по повторному выбору того же пункта:
                  // иначе список выглядел бы зависшим.
                  onSelect(option.id);
                  setIsOpen(false);
                }}
              >
                {/* Значок и подпись — одна группа: иначе `justify-between`
                    развёл бы их по разным краям строки. */}
                <View className="flex-1 flex-row items-center gap-2.5">
                  {option.icon}
                  <Text className={labelClass(isLocked)}>{option.label}</Text>
                </View>
                {isLocked && <LockIcon size={LOCK_SIZE} />}
                {isSelected && !isLocked && <CheckIcon size={CHECK_SIZE} />}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

/**
 * Классы строки собираются функцией и не меняются у живого элемента: строка
 * пересоздаётся по ключу вместе с выбором (nativewind#1536).
 */
const rowClass = (isSelected: boolean, isLocked: boolean): string => {
  const base = 'min-h-11 flex-row items-center justify-between rounded-btn-sm px-3 py-2';

  if (isSelected) return `${base} bg-honey`;

  return `${base} ${isLocked ? 'bg-butter' : 'bg-card'}`;
};

const labelClass = (isLocked: boolean): string =>
  isLocked ? 'font-body-bold text-body-md text-sand' : 'font-body-bold text-body-md text-ink';
