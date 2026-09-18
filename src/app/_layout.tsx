import '@/global.css';
// Инициализация i18next до первого рендера; провайдер не нужен —
// initReactI18next регистрирует инстанс глобально.
import '@/i18n';

import { Stack } from 'expo-router';

import { useAppFonts } from '@/hooks/use-app-fonts';

// Временный каркас ради пунктов 1.2–1.3: фон butter и дерево маршрутов
// по ARCHITECTURE §4 приезжают в пункте 1.4.
const RootLayout = () => {
  const isFontsReady = useAppFonts();

  if (!isFontsReady) {
    return null;
  }

  return <Stack />;
};

export default RootLayout;
