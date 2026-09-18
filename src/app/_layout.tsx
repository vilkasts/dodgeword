import '@/global.css';

import { Stack } from 'expo-router';

import { useAppFonts } from '@/hooks/use-app-fonts';

// Временный каркас ради пункта 1.2: провайдер i18n, фон butter и дерево
// маршрутов по ARCHITECTURE §4 приезжают в пункте 1.4.
const RootLayout = () => {
  const isFontsReady = useAppFonts();

  if (!isFontsReady) {
    return null;
  }

  return <Stack />;
};

export default RootLayout;
