import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';

// Заглушка: настоящий экран настроек — пункт 8.2 плана. Существует, чтобы
// на главном экране была кнопка «Настройки» (LAUNCH-01).
const SettingsStub = () => {
  const { t } = useTranslation('common');
  const router = useRouter();

  return (
    <Screen testID="settings">
      <View className="flex-1 justify-center gap-4">
        <Text className="font-display text-display-sm text-ink">{t('comingSoon')}</Text>
        <Button
          label={t('back')}
          testID="settings.btn-back"
          variant="secondary"
          onPress={router.back}
        />
      </View>
    </Screen>
  );
};

export default SettingsStub;
