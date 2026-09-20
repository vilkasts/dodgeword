import type { FC, ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Тон экрана: заслонка передачи телефона целиком медовая (DESIGN.md). */
type ScreenTone = 'butter' | 'honey';

type ScreenProps = {
  children: ReactNode;
  testID?: string;
  isScrollable?: boolean;
  tone?: ScreenTone;
};

const backgroundByTone: Record<ScreenTone, string> = {
  butter: 'bg-butter',
  honey: 'bg-honey',
};

// Отступ экрана из DESIGN.md «Сквозные правила экранов». Экспортируется,
// потому что накладываемые слои позиционируются от края экрана, а замеры
// содержимого (onLayout) идут от внутренней рамки — разница ровно в него.
export const SCREEN_PADDING = 24;
// contentContainerStyle не принимает className — отсюда инлайн с константой.
// flexGrow держит короткий экран прежним: распорка `flex-1` работает, кнопка
// остаётся внизу; прокрутка включается только когда содержимое переросло экран.
const SCROLL_CONTENT_PADDING = { flexGrow: 1, padding: SCREEN_PADDING };

// Единственный способ держать контент вне выреза и системных полос.
// Вырезы — рантайм-значения устройства, классами не выражаются: это то самое
// исключение из запрета инлайновых стилей (CLAUDE.md «Стиль кода»).
export const Screen: FC<ScreenProps> = ({
  children,
  testID,
  isScrollable = false,
  tone = 'butter',
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      className={`flex-1 ${backgroundByTone[tone]}`}
      style={{
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
      testID={testID}
    >
      {isScrollable ? (
        // Отступ уезжает внутрь прокрутки: ScrollView режет по своим границам,
        // а тени-«наклейки» и наклон карточек выходят за габариты элементов.
        <ScrollView
          contentContainerStyle={SCROLL_CONTENT_PADDING}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View className="flex-1 p-6">{children}</View>
      )}
    </View>
  );
};
