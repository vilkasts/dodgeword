import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

// Заглушка главного экрана: настоящий экран по макету Main — пункт 5.1.
const Index = () => {
  const { t } = useTranslation('main');

  return (
    <View className="flex-1 items-center justify-center gap-3 bg-butter px-6">
      <Text className="font-display text-display-lg text-ink">Dodgeword</Text>
      <Text className="text-center font-body text-base text-cocoa">{t('tagline')}</Text>
    </View>
  );
};

export default Index;
