import { Comfortaa_700Bold } from '@expo-google-fonts/comfortaa/700Bold';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

// Подпути пакетов (а не корень) — иначе Metro тянет в бандл все 21 начертание
// Comfortaa и Nunito вместо четырёх нужных.
// Имена семейств совпадают с токенами font-display/font-body* в tailwind.config.js.
const appFonts = {
  Comfortaa_700Bold,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
};

SplashScreen.preventAutoHideAsync();

/** Грузит шрифты и держит сплэш, пока они не готовы. Возвращает готовность к рендеру. */
export const useAppFonts = (): boolean => {
  const [isLoaded, loadingError] = useFonts(appFonts);
  // Сбой загрузки тоже «готовность»: лучше системный шрифт, чем вечный сплэш.
  const isFontsReady = isLoaded || loadingError !== null;

  useEffect(() => {
    if (isFontsReady) {
      SplashScreen.hideAsync();
    }
  }, [isFontsReady]);

  return isFontsReady;
};
