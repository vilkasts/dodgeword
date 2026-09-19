import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';

// Заглушка: настоящий экран игроков — пункт 5.3 плана. Существует, чтобы
// работала кнопка «Дальше» экрана барабанов (SETUP-01).
const PlayersStub = () => {
  const { t } = useTranslation('common');
  const router = useRouter();

  return (
    <Screen testID="players">
      <View className="flex-1 justify-center gap-4">
        <Text className="font-display text-display-sm text-ink">{t('comingSoon')}</Text>
        <Button
          label={t('back')}
          testID="players.btn-back"
          variant="secondary"
          onPress={router.back}
        />
      </View>
    </Screen>
  );
};

export default PlayersStub;
