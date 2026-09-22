import type { FC, ReactNode, RefObject } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Тон экрана: заслонка передачи телефона целиком медовая, итог подрыва —
 * на подложке опасности, итог «угадали» — на подложке успеха (DESIGN.md).
 * У исхода хода есть цвет, и это тот же цвет, что у мин и таймеров.
 */
export type ScreenTone = 'butter' | 'honey' | 'blast' | 'leaf-bg';

type ScreenProps = {
  children: ReactNode;
  testID?: string;
  isScrollable?: boolean;
  tone?: ScreenTone;
  /**
   * Ссылка на прокрутку для экранов с полями ввода: под клавиатуру содержимое
   * подводит сам экран, потому что только он знает, что именно должно остаться
   * видимым — поле или карточка целиком.
   */
  scrollRef?: RefObject<ScrollView | null>;
};

const backgroundByTone: Record<ScreenTone, string> = {
  butter: 'bg-butter',
  honey: 'bg-honey',
  blast: 'bg-blast',
  'leaf-bg': 'bg-leaf-bg',
};

// Отступ экрана из DESIGN.md «Сквозные правила экранов». Экспортируется,
// потому что накладываемые слои позиционируются от края экрана, а замеры
// содержимого (onLayout) идут от внутренней рамки — разница ровно в него.
export const SCREEN_PADDING = 24;
// contentContainerStyle не принимает className — отсюда инлайн с константой.
// flexGrow держит короткий экран прежним: распорка `flex-1` работает, кнопка
// остаётся внизу; прокрутка включается только когда содержимое переросло экран.
const SCROLL_CONTENT_PADDING = { flexGrow: 1, padding: SCREEN_PADDING };
const FILL = { flex: 1 };
// iOS сам экран не поднимает — без этого клавиатура закрывает нижние поля и
// кнопку (в раунде 5 полей ловушек семь). На Android это делает система.
const KEYBOARD_BEHAVIOR = Platform.OS === 'ios' ? 'padding' : undefined;
/**
 * Граница между двумя разными вырезами снизу. До неё это тонкая полоска жеста
 * (или домашняя чёрточка iOS): система рисует её **поверх** содержимого, и
 * собственного отступа экрана хватает, чтобы кнопка под неё не залезла. Выше —
 * настоящая панель с тремя кнопками, под которую содержимое пускать нельзя.
 */
const GESTURE_BAR_MAX = 40;

// Единственный способ держать контент вне выреза и системных полос.
// Вырезы — рантайм-значения устройства, классами не выражаются: это то самое
// исключение из запрета инлайновых стилей (CLAUDE.md «Стиль кода»).
export const Screen: FC<ScreenProps> = ({
  children,
  testID,
  isScrollable = false,
  tone = 'butter',
  scrollRef,
}) => {
  const insets = useSafeAreaInsets();
  // Снизу вырез и отступ макета складывались, и под кнопками оставалась двойная
  // пустота. Отступ экрана — тоже часть безопасной зоны, поэтому под тонкой
  // полоской жеста он остаётся единственным, а под панелью с кнопками к нему
  // добавляется недостающее. Фон в обоих случаях доходит до кромки: он лежит на
  // этом же блоке, отступ внутри него.
  const bottomInset =
    insets.bottom > GESTURE_BAR_MAX ? Math.max(insets.bottom - SCREEN_PADDING, 0) : 0;

  return (
    <View
      className={`flex-1 ${backgroundByTone[tone]}`}
      style={{
        paddingTop: insets.top,
        paddingBottom: bottomInset,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
      testID={testID}
    >
      <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} style={FILL}>
        {isScrollable ? (
          // Отступ уезжает внутрь прокрутки: ScrollView режет по своим границам,
          // а тени-«наклейки» и наклон карточек выходят за габариты элементов.
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={SCROLL_CONTENT_PADDING}
            // Касание по кнопке при открытой клавиатуре иначе съедается первым
            // тапом, который её закрывает.
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          // Касание мимо полей убирает клавиатуру; accessible=false — обёртка
          // не должна становиться отдельным элементом для скринридера.
          <Pressable accessible={false} className="flex-1 p-6" onPress={Keyboard.dismiss}>
            {children}
          </Pressable>
        )}
      </KeyboardAvoidingView>
    </View>
  );
};
