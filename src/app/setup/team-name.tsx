import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';

// Заглушка: настоящий экран барабанов — пункт 5.2 плана. Существует, чтобы
// проходился LAUNCH-04 — переход на подготовку после подтверждения.
const TeamNameStub = () => {
  const { t } = useTranslation('common');
  const router = useRouter();

  return (
    <Screen testID="team-name">
      <View className="flex-1 justify-center gap-4">
        <Text className="font-display text-display-sm text-ink">{t('comingSoon')}</Text>
        <Button
          label={t('back')}
          testID="team-name.btn-back"
          variant="secondary"
          onPress={router.back}
        />
      </View>
    </Screen>
  );
};

export default TeamNameStub;
