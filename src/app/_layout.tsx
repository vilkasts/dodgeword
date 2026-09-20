import '@/global.css';
// Инициализация i18next до первого рендера; провайдер не нужен —
// initReactI18next регистрирует инстанс глобально.
import '@/i18n';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { changeLanguage } from 'i18next';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAppFonts } from '@/hooks/use-app-fonts';
import { usePackLanguage } from '@/hooks/use-pack-language';
import { useGameStore } from '@/store/game-store';

// Корень жестов: без него перетаскивание карточек (SETUP-12) не получает
// событий. Стиль инлайном — этот компонент не знает про классы NativeWind.
const ROOT_STYLE = { flex: 1 };

const RootLayout = () => {
  const isFontsReady = useAppFonts();
  const language = useGameStore((state) => state.language);
  const setPackLanguage = useGameStore((state) => state.setPackLanguage);
  const packLanguage = usePackLanguage();

  // Язык применяется здесь, а не в store: i18n — соседний слой приложения, и
  // store о нём не знает (ARCHITECTURE §3). null — язык устройства, его уже
  // определил `src/i18n` при инициализации, трогать нечего.
  useEffect(() => {
    if (language === null) return;

    void changeLanguage(language);
  }, [language]);

  // Обратная сторона той же дороги: store узнаёт, из какого языка брать слова.
  // Преобразование локали живёт в хуке, здесь только доставка (ARCHITECTURE §3).
  useEffect(() => {
    setPackLanguage(packLanguage);
  }, [packLanguage, setPackLanguage]);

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
