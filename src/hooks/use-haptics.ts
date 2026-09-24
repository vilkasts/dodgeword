import * as Haptics from 'expo-haptics';
import { useCallback, useMemo } from 'react';

/** Отзвук после удара: один толчок читается как уведомление, два — как лязг. */
const ECHO_DELAY_MS = 60;

type Haptic = {
  /** Столкновение: резкий толчок и отзвук (экран мечей). */
  clash: () => void;
  /** Одиночный щелчок: монета легла, кубик встал. */
  tap: () => void;
  /**
   * Лёгкий щелчок барабана: системный «выбор», как у колёс выбора даты.
   * Частый — поэтому самый слабый из толчков.
   */
  tick: () => void;
  /**
   * «Мимо» у судьи (правила 1.26): системная «ошибка», двойной толчок. Иначе
   * нажатие было не заметить — менялся только маркер, а судья смотрит в комнату.
   */
  miss: () => void;
};

/**
 * Тактильный отклик приложения в одном месте.
 *
 * Вызовы намеренно ничего не возвращают и глотают ошибку: на эмуляторе, на
 * устройстве без моторчика и при выключенной в системе вибрации хаптика
 * просто не срабатывает — это не повод ломать анимацию.
 *
 * Здесь же появится общий выключатель из настроек (пункт 9.1 плана).
 */
export const useHaptics = (): Haptic => {
  const clash = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => undefined);
    setTimeout(() => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    }, ECHO_DELAY_MS);
  }, []);

  const tap = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
  }, []);

  const tick = useCallback(() => {
    void Haptics.selectionAsync().catch(() => undefined);
  }, []);

  const miss = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
  }, []);

  return useMemo(() => ({ clash, tap, tick, miss }), [clash, tap, tick, miss]);
};
