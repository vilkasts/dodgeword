import { Stack, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, View } from 'react-native';

import { PackExhaustedLayer } from '@/components/game/pack-exhausted-layer';
import { ADDON_ITEMS, AddonOffer } from '@/components/ui/addon-offer';
import { CoinButton } from '@/components/setup/coin-button';
import { ModeCard } from '@/components/setup/mode-card';
import { BackButton } from '@/components/ui/back-button';
import { Card } from '@/components/ui/card';
import { Dropdown } from '@/components/ui/dropdown';
import { EdgeSwipeArea } from '@/components/ui/edge-swipe-area';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { GameConfig, isDifficultyLocked, isPackLocked, teamDisplayName } from '@/game';
import type { GameMode, WordDifficulty } from '@/game';
import { useTeamNameLists } from '@/hooks/use-team-names';
import { useWordPacks } from '@/hooks/use-word-packs';
import { useHaptics } from '@/hooks/use-haptics';
import { useGameStore } from '@/store/game-store';

/** Пауза после остановки монеты: защита от второго нажатия подряд. */
const READY_DELAY_MS = 400;
const SETUP_STEP = 3;
const SETUP_STEPS_TOTAL = 3;

/** Порядок карточек — от мягкого к злому, как на макете `Mode`. */
const MODES: readonly GameMode[] = ['EASY', 'NORMAL', 'HARDCORE'];
const MODE_CHIPS: Record<GameMode, 'success' | 'default' | 'accent'> = {
  EASY: 'success',
  NORMAL: 'default',
  HARDCORE: 'accent',
};
/** Крен выбранной карточки чередуется: первая влево, вторая вправо, третья влево. */
const EVEN = 2;
/** «Микс» — это отсутствие фильтра, он же значение по умолчанию. */
const MIX = 'MIX';
type DifficultyId = WordDifficulty | typeof MIX;
const DIFFICULTY_IDS: readonly DifficultyId[] = ['SIMPLE', 'MEDIUM', 'HARD', MIX];
const difficultyId = (difficulty: WordDifficulty | null): DifficultyId => difficulty ?? MIX;

const ModeScreen = () => {
  const teamNames = useTeamNameLists();
  const wordPacks = useWordPacks();
  const { t } = useTranslation('setup-mode');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();

  const setup = useGameStore((state) => state.setup);
  // EVENING-04: партия идущего вечера начинается прямо отсюда — «шаг 3 из 3» врал бы.
  const isEveningGame = useGameStore((state) => state.session !== null);
  const setGameMode = useGameStore((state) => state.setGameMode);
  const setWordPack = useGameStore((state) => state.setWordPack);
  const setDifficulty = useGameStore((state) => state.setDifficulty);
  const flipCoin = useGameStore((state) => state.flipCoin);
  const startGame = useGameStore((state) => state.startGame);
  const isAddonUnlocked = useGameStore((state) => state.isAddonUnlocked);
  const resetCoin = useGameStore((state) => state.resetCoin);
  const resetWordPack = useGameStore((state) => state.resetWordPack);

  const { tap } = useHaptics();

  // Монета крутится, пока не доехала: до этого результат показывать нельзя.
  const [spinToken, setSpinToken] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  // Кнопка меняет смысл с «бросить» на «начать», поэтому после остановки
  // держит паузу: второе нажатие подряд иначе проскочило бы результат.
  const [isReady, setIsReady] = useState(false);
  const [isPackExhausted, setIsPackExhausted] = useState(false);
  // Предложение дополнения — слой поверх экрана; null — закрыто.
  const [isOfferShown, setIsOfferShown] = useState(false);
  const [isPurchaseSoonShown, setIsPurchaseSoonShown] = useState(false);

  const onLockedPress = useCallback(() => {
    setIsPurchaseSoonShown(false);
    setIsOfferShown(true);
  }, []);

  const onCloseOffer = useCallback(() => setIsOfferShown(false), []);
  // Платежи стора — пункт 10 плана; до него честнее сказать, чем открыть даром.
  const onBuyAddon = useCallback(() => setIsPurchaseSoonShown(true), []);

  const onFlip = useCallback(() => {
    flipCoin();
    setIsFlipping(true);
    setIsReady(false);
    setSpinToken((token) => token + 1);
  }, [flipCoin]);

  const onSettled = useCallback(() => {
    setIsFlipping(false);
    tap();
    setTimeout(() => setIsReady(true), READY_DELAY_MS);
  }, [tap]);

  const onStart = useCallback(() => {
    // Набор мог исчерпаться за прошлые вечера (WORDS-04) — партия не начнётся.
    void startGame().then((result) => {
      if (result === 'STARTED') {
        // `replace` меняет только верхний экран стека, поэтому под партией
        // оставались экраны подготовки — и жест «назад» уводил на состав уже
        // идущей партии (6.1.4). Стек подготовки выбрасывается целиком.
        router.dismissAll();
        router.replace('/game');
      } else setIsPackExhausted(true);
    });
  }, [router, startGame]);

  const onBack = useCallback((): boolean => {
    if (router.canGoBack()) router.back();
    else router.replace('/setup/players');

    return true;
  }, [router]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBack);

    return () => subscription.remove();
  }, [onBack]);

  /**
   * Каждый вход на экран начинает жребий заново: ушли что-то поправить —
   * бросаете снова. Сбрасывается только он, режим и набор остаются
   * выбранными. Сброс на входе, а не на выходе: уйти можно и жестом «назад»
   * на iOS, который ни одну кнопку не трогает.
   */
  useEffect(() => resetCoin(), [resetCoin]);

  if (setup === null) return null;

  const firstTeam = setup.firstTeam;
  const isCoinSettled = firstTeam !== null && !isFlipping;

  return (
    <>
      {/* Жест от края обязан делать то же, что стрелка в углу: у шага есть
          подшаги (вторая команда), и родной жест стека проскакивал бы их
          целиком, выбрасывая на предыдущий экран (6.1.4). */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <EdgeSwipeArea onSwipe={onBack} />

      <Screen isScrollable testID="setup-mode">
        <View className="flex-1 gap-3.5">
          <ScreenHeader
            action={
              <BackButton
                accessibilityLabel={tCommon('back')}
                testID="setup.btn-back"
                onPress={onBack}
              />
            }
            label={
              isEveningGame
                ? t('eveningLabel')
                : t('step', { step: SETUP_STEP, total: SETUP_STEPS_TOTAL })
            }
            title={t('title')}
          />

          {MODES.map((mode, index) => (
            <ModeCard
              chipLabel={t(`modes.${mode}.chip`)}
              chipVariant={MODE_CHIPS[mode]}
              isSelected={setup.gameMode === mode}
              key={mode}
              // Числа режима — из правил, а не из строки: §16 обещает, что они поедут.
              note={t(`modes.${mode}.note`, {
                seconds: GameConfig.modes[mode].mineSetupDurationSec ?? 0,
                answers: GameConfig.modes[mode].answersPerTurn ?? 0,
              })}
              testID={`setup.mode-${mode.toLowerCase()}`}
              tilt={index % EVEN === 0 ? 'left' : 'right'}
              title={t(`modes.${mode}.title`)}
              onPress={() => setGameMode(mode)}
            />
          ))}

          <Card testID="setup.pack-card">
            {/* Тот же шаг, что и внутри списка между кнопкой и раскрытой частью. */}
            <View className="gap-2">
              <Dropdown
                label={t('difficultyLabel')}
                options={DIFFICULTY_IDS.map((id) => ({
                  id,
                  label: t(`difficulties.${id}`),
                  isLocked: id !== MIX && isDifficultyLocked(id, isAddonUnlocked),
                }))}
                selectedId={difficultyId(setup.difficulty)}
                testID="setup.difficulty"
                onLockedPress={onLockedPress}
                onSelect={(id) => setDifficulty(id === MIX ? null : (id as WordDifficulty))}
              />

              {/* Тематика — это и есть набор слов: «Классика», дальше добавятся. */}
              <Dropdown
                label={t('packLabel')}
                options={wordPacks.map((pack) => ({
                  id: pack.id,
                  label: pack.name,
                  isLocked: isPackLocked(pack.id, isAddonUnlocked),
                }))}
                selectedId={setup.wordPackId}
                testID="setup.pack"
                onLockedPress={onLockedPress}
                onSelect={setWordPack}
              />
            </View>
          </Card>

          <View className="flex-1" />

          {/* Подписи над кнопкой нет: и вопрос, и ответ живут на самой монете.
            Результат приходит на неё, пока надпись погашена броском, поэтому
            победитель не мелькает раньше остановки. Второе нажатие — старт. */}
          <CoinButton
            isDisabled={isFlipping}
            label={
              isCoinSettled
                ? t('coinResult', { team: teamDisplayName(teamNames, setup.teams[firstTeam]) })
                : t('coin')
            }
            spinToken={spinToken}
            testID={isCoinSettled ? 'setup.btn-start' : 'setup.btn-coin'}
            onPress={isReady ? onStart : onFlip}
            onSettled={onSettled}
          />
        </View>

        {/* WORDS-04: партия не начнётся без слова. Крестик оставляет на экране —
            здесь же можно выбрать другой набор. */}
        {isPackExhausted && (
          <PackExhaustedLayer
            isAddonUnlocked={isAddonUnlocked}
            packName={
              wordPacks.find((pack) => pack.id === setup.wordPackId)?.name ?? setup.wordPackId
            }
            testID="setup.pack-exhausted"
            onClose={() => setIsPackExhausted(false)}
            onReset={() => {
              setIsPackExhausted(false);
              void resetWordPack(setup.wordPackId).then(onStart);
            }}
          />
        )}

        {isOfferShown && (
          <AddonOffer
            buyLabel={tCommon('addon.buy')}
            closeLabel={tCommon('addon.close')}
            items={ADDON_ITEMS.map((item) => tCommon(`addon.items.${item}`))}
            note={tCommon('addon.note')}
            soonLabel={isPurchaseSoonShown ? tCommon('addon.soon') : null}
            testID="setup.addon-offer"
            title={tCommon('addon.title')}
            onBuy={onBuyAddon}
            onClose={onCloseOffer}
          />
        )}
      </Screen>
    </>
  );
};

export default ModeScreen;
