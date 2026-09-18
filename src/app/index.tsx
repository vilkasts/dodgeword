import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

// Временный экран (пункты 1.2–1.3): показывает, что токены, шрифты и i18n
// доехали до экрана. Заглушка по макету — пункт 1.4.
const Index = () => {
  const { t, i18n } = useTranslation('main');

  return (
    <View className="flex-1 items-center justify-center gap-2 bg-butter">
      <Text className="font-display text-display-lg text-ink">Dodgeword</Text>
      <Text className="font-body-extrabold text-base text-ink">{t('newGame')}</Text>
      <Text className="font-body-bold text-base text-ink">{t('continue')}</Text>
      <Text className="font-body text-base text-cocoa">{t('settings')}</Text>
      <Text className="font-body text-label text-sand">{i18n.language}</Text>
    </View>
  );
};

export default Index;
