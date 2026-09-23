import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import credits from '@/assets/credits.json';
import { CreditsCard } from '@/components/about/credits-card';
import { BackButton } from '@/components/ui/back-button';
import { Card } from '@/components/ui/card';
import { MascotCat } from '@/components/ui/mascot-cat';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';

/** Холст кота 2.0 — 80 в ширину против 64 у простого: ×1.25 держит голову прежней. */
const CAT_SIZE = 120;

/**
 * «О приложении» (пункт плана 9.5): кто сделал игру и чьим трудом она играет.
 *
 * Экран существует не ради вежливости: две из трёх мелодий прикрытия идут под
 * CC BY, а эта лицензия разрешает использование в платном приложении ровно при
 * одном условии — назвать автора. Без этого списка условие не выполнено.
 */
const About = () => {
  const { t } = useTranslation('about');
  const router = useRouter();

  return (
    <Screen isScrollable testID="about">
      <View className="gap-4">
        <ScreenHeader
          action={
            <BackButton
              accessibilityLabel={t('back')}
              testID="about.btn-back"
              onPress={router.back}
            />
          }
          label={t('label')}
          title={t('title')}
          titleTestID="about.title"
        />

        <Card testID="about.authors-card">
          <View className="items-center gap-3">
            <MascotCat emotion="calm" size={CAT_SIZE} />
            <Text className="text-center font-body text-body-md text-ink">{t('authors')}</Text>
            <Text className="text-center font-body text-body-sm text-cocoa">{t('thanks')}</Text>
          </View>
        </Card>

        <CreditsCard
          authorLabel={(author) => t('authorLine', { author })}
          credits={credits.music}
          label={t('music.label')}
          note={t('music.note')}
          testID="about.music-card"
        />

        <CreditsCard
          authorLabel={(author) => t('authorLine', { author })}
          credits={credits.fonts}
          label={t('fonts.label')}
          note={t('fonts.note')}
          testID="about.fonts-card"
        />
      </View>
    </Screen>
  );
};

export default About;
