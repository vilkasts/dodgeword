import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';

// Заглушка: настоящий экран режима и старта — пункт 5.4 плана. Существует,
// чтобы работала кнопка «Дальше» экрана игроков (SETUP-01).
const ModeStub = () => {
  const { t } = useTranslation('common');
  const router = useRouter();

  return (
    <Screen testID="setup-mode">
      <View className="flex-1 justify-center gap-4">
        <Text className="font-display text-display-sm text-ink">{t('comingSoon')}</Text>
        <Button
          label={t('back')}
          testID="setup.btn-back"
          variant="secondary"
          onPress={router.back}
        />
      </View>
    </Screen>
  );
};

export default ModeStub;
