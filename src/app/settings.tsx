import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { WordPacksCard } from '@/components/settings/word-packs-card';
import { AddonOffer } from '@/components/ui/addon-offer';
import { BackButton } from '@/components/ui/back-button';
import { Card } from '@/components/ui/card';
import { ChevronIcon } from '@/components/ui/chevron-icon';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dropdown } from '@/components/ui/dropdown';
import { FlagIcon, type FlagCountry } from '@/components/ui/flag-icon';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { isPackLocked } from '@/game';
import { useWordPacks } from '@/hooks/use-word-packs';
import { useGameStore, type AppLanguage } from '@/store/game-store';

/**
 * Языки списком, а не `Object.keys` локалей: порядок пунктов — решение
 * дизайна, а флаг принадлежит стране, не языку, поэтому у `en` он
 * американский, а не «английский вообще».
 */
const LANGUAGES: readonly { id: AppLanguage; flag: FlagCountry }[] = [
  { id: 'ru', flag: 'ru' },
  { id: 'en', flag: 'us' },
];

const FLAG_WIDTH = 26;
const CHEVRON_SIZE = 20;
/** Состав дополнения — тот же список, что на экране режима (§14.1). */
const ADDON_ITEMS = ['packs', 'hard', 'traps'] as const;

/** Какое окно открыто поверх экрана; null — ни одного. */
type SettingsDialog =
  { kind: 'ADDON' } | { kind: 'RESET_PACK'; packId: string } | { kind: 'HOW_TO_PLAY' };

const Settings = () => {
  const { t, i18n } = useTranslation('settings');
  // §14.1: предложение дополнения одно на всё приложение, поэтому его тексты
  // живут в общем namespace, а не повторяются рядом с каждым замком.
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const [dialog, setDialog] = useState<SettingsDialog | null>(null);

  const language = useGameStore((state) => state.language);
  const setLanguage = useGameStore((state) => state.setLanguage);
  const isAddonUnlocked = useGameStore((state) => state.isAddonUnlocked);
  const usedWordCounts = useGameStore((state) => state.usedWordCounts);
  const refreshUsedWordCounts = useGameStore((state) => state.refreshUsedWordCounts);
  const resetWordPack = useGameStore((state) => state.resetWordPack);
  const wordPacks = useWordPacks();

  useEffect(() => {
    void refreshUsedWordCounts();
  }, [refreshUsedWordCounts]);

  // null — язык устройства: в списке отмечен тот, на котором приложение сейчас.
  const selectedId: AppLanguage = language ?? (i18n.language === 'ru' ? 'ru' : 'en');

  const packs = wordPacks.map((pack) => {
    const isLocked = isPackLocked(pack.id, isAddonUnlocked);

    return {
      id: pack.id,
      name: pack.name,
      isLocked,
      note: isLocked
        ? t('packs.locked')
        : t('packs.progress', {
            used: usedWordCounts[pack.id] ?? 0,
            total: pack.words.length,
          }),
    };
  });

  const onConfirmReset = useCallback(() => {
    if (dialog?.kind !== 'RESET_PACK') return;

    void resetWordPack(dialog.packId);
    setDialog(null);
  }, [dialog, resetWordPack]);

  return (
    <Screen testID="settings">
      <View className="flex-1 gap-4">
        <ScreenHeader
          action={
            <BackButton
              accessibilityLabel={t('back')}
              testID="settings.btn-back"
              onPress={router.back}
            />
          }
          label={t('label')}
          title={t('title')}
          titleTestID="settings.title"
        />

        <Card testID="settings.language-card">
          <Dropdown
            label={t('languageLabel')}
            options={LANGUAGES.map((item) => ({
              id: item.id,
              label: t(`languages.${item.id}`),
              icon: <FlagIcon country={item.flag} width={FLAG_WIDTH} />,
            }))}
            selectedId={selectedId}
            testID="settings.language"
            onLockedPress={() => undefined}
            onSelect={(id) => setLanguage(id as AppLanguage)}
          />
        </Card>

        <WordPacksCard
          label={t('packs.label')}
          packs={packs}
          resetLabel={t('packs.reset')}
          onLockedPress={() => setDialog({ kind: 'ADDON' })}
          onReset={(packId) => setDialog({ kind: 'RESET_PACK', packId })}
        />

        {/* ⚠ Заглушка: правила для игроков — пункт 8.2.3 плана. */}
        <Pressable
          accessibilityRole="button"
          testID="settings.btn-how-to-play"
          onPress={() => setDialog({ kind: 'HOW_TO_PLAY' })}
        >
          <Card testID="settings.how-to-play-card">
            <View className="min-h-11 flex-row items-center justify-between">
              <Text className="font-body-extrabold text-body-md text-ink">{t('howToPlay')}</Text>
              <ChevronIcon size={CHEVRON_SIZE} />
            </View>
          </Card>
        </Pressable>

        {/* Прижата к низу: благодарности читают последними, и своим местом
            кнопка это и говорит. `mt-auto` съедает остаток колонки, поэтому
            карточки выше сохраняют свои отступы. */}
        <Pressable
          accessibilityRole="button"
          className="mt-auto"
          testID="settings.btn-about"
          onPress={() => router.push('/about')}
        >
          <Card testID="settings.about-card">
            <View className="min-h-11 flex-row items-center justify-between">
              <Text className="font-body-extrabold text-body-md text-ink">{t('about')}</Text>
              <ChevronIcon size={CHEVRON_SIZE} />
            </View>
          </Card>
        </Pressable>

        {dialog?.kind === 'ADDON' && (
          <AddonOffer
            buyLabel={tCommon('addon.buy')}
            closeLabel={tCommon('addon.close')}
            items={ADDON_ITEMS.map((item) => tCommon(`addon.items.${item}`))}
            note={tCommon('addon.note')}
            soonLabel={tCommon('addon.soon')}
            testID="settings.addon-offer"
            title={tCommon('addon.title')}
            onBuy={() => setDialog(null)}
            onClose={() => setDialog(null)}
          />
        )}

        {dialog?.kind === 'RESET_PACK' && (
          <ConfirmDialog
            closeLabel={t('resetConfirm.close')}
            confirmLabel={t('resetConfirm.confirm')}
            note={t('resetConfirm.note')}
            testID="settings.reset-pack-dialog"
            title={t('resetConfirm.title')}
            onClose={() => setDialog(null)}
            onConfirm={onConfirmReset}
          />
        )}

        {dialog?.kind === 'HOW_TO_PLAY' && (
          <ConfirmDialog
            closeLabel={t('howToPlaySoon.close')}
            confirmLabel={t('howToPlaySoon.confirm')}
            note={t('howToPlaySoon.note')}
            testID="settings.how-to-play-dialog"
            title={t('howToPlay')}
            onClose={() => setDialog(null)}
            onConfirm={() => setDialog(null)}
          />
        )}
      </View>
    </Screen>
  );
};

export default Settings;
