import '@/global.css';
// Инициализация i18next до первого рендера; провайдер не нужен —
// initReactI18next регистрирует инстанс глобально.
import '@/i18n';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAppFonts } from '@/hooks/use-app-fonts';

// Корень жестов: без него перетаскивание карточек (SETUP-12) не получает
// событий. Стиль инлайном — этот компонент не знает про классы NativeWind.
const ROOT_STYLE = { flex: 1 };

const RootLayout = () => {
  const isFontsReady = useAppFonts();

  if (!isFontsReady) {
    return null;
  }

  return (
    // Провайдер обязателен: на нём держатся отступы Screen (useSafeAreaInsets)
    <GestureHandlerRootView style={ROOT_STYLE}>
      <SafeAreaProvider>
        {/* Шапок нет: макеты полноэкранные, каждый экран рисует свой верх сам (DESIGN.md) */}
        <Stack screenOptions={{ headerShown: false }} />
        {/* Тема единственная и светлая — иконки статус-бара всегда тёмные */}
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
