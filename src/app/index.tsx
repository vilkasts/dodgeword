import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';

// Временная галерея примитивов (пункт 1.5) — сверять с бордом Style канваса.
// Настоящий главный экран по макету Main — пункт 5.1.
const noop = () => {};

const Index = () => {
  const { t } = useTranslation('main');

  return (
    <ScrollView className="flex-1 bg-butter">
      <View className="gap-3 p-6">
        <Text className="font-display text-display-md text-ink">Dodgeword</Text>
        <Text className="font-body text-base text-cocoa">{t('tagline')}</Text>

        <Text className="font-body-extrabold text-label text-cocoa">КОМПОНЕНТЫ</Text>
        <Button label="Primary — главное действие" testID="gallery.btn-primary" onPress={noop} />
        <Button
          label="Success — «Угадали!»"
          testID="gallery.btn-success"
          variant="success"
          onPress={noop}
        />
        <Button
          label="Secondary"
          testID="gallery.btn-secondary"
          variant="secondary"
          onPress={noop}
        />
        <Button
          label="Пропустить — слово сгорает 🔥"
          testID="gallery.btn-ghost"
          variant="ghost"
          onPress={noop}
        />
        <Button label="Недоступно" isDisabled testID="gallery.btn-disabled" onPress={noop} />

        <View className="flex-row flex-wrap gap-2">
          <Chip label="Чип" testID="gallery.chip-default" />
          <Chip label="Чип-акцент" testID="gallery.chip-accent" variant="accent" />
          <Chip label="+1" testID="gallery.chip-success" variant="success" />
          <Chip label="куплено ✓" testID="gallery.chip-dark" variant="dark" />
        </View>

        <Card testID="gallery.card-default">
          <Text className="font-body text-base text-ink">Карточка-наклейка</Text>
        </Card>
        <Card testID="gallery.card-highlighted" tilt="right" variant="highlighted">
          <Text className="font-body-extrabold text-base text-ink">Выделенная, с поворотом</Text>
        </Card>
      </View>
    </ScrollView>
  );
};

export default Index;
