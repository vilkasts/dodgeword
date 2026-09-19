import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';

// Заглушка: настоящие экраны хода — этап 6 плана. Существует, чтобы работала
// кнопка «Продолжить» главного экрана (LAUNCH-03).
const GameStub = () => {
  const { t } = useTranslation('common');
  const router = useRouter();

  return (
    <Screen testID="game">
      <View className="flex-1 justify-center gap-4">
        <Text className="font-display text-display-sm text-ink">{t('comingSoon')}</Text>
        <Button
          label={t('back')}
          testID="game.btn-back"
          variant="secondary"
          onPress={router.back}
        />
      </View>
    </Screen>
  );
};

export default GameStub;
