import '@/global.css';
// Инициализация i18next до первого рендера; провайдер не нужен —
// initReactI18next регистрирует инстанс глобально.
import '@/i18n';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useAppFonts } from '@/hooks/use-app-fonts';

const RootLayout = () => {
  const isFontsReady = useAppFonts();

  if (!isFontsReady) {
    return null;
  }

  return (
    <>
      {/* Шапок нет: макеты полноэкранные, каждый экран рисует свой верх сам (DESIGN.md) */}
      <Stack screenOptions={{ headerShown: false }} />
      {/* Тема единственная и светлая — иконки статус-бара всегда тёмные */}
      <StatusBar style="dark" />
    </>
  );
};

export default RootLayout;
