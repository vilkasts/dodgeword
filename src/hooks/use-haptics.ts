import * as Haptics from 'expo-haptics';
import { useCallback, useMemo } from 'react';

/** Отзвук после удара: один толчок читается как уведомление, два — как лязг. */
const ECHO_DELAY_MS = 60;

/**
 * Подрыв мины: детонация и два затухающих отзвука — «бах — тр — тр». Такт взят
 * у анимации плашки (`mine-plate.tsx`): вспышка в пике на 90 мс, дрожь
 * разворачивается каждые 45 мс, отзвуки ложатся на каждый второй разворот.
 */
const BLAST_PULSES = [
  { delayMs: 0, style: Haptics.ImpactFeedbackStyle.Heavy },
  { delayMs: 90, style: Haptics.ImpactFeedbackStyle.Medium },
  { delayMs: 180, style: Haptics.ImpactFeedbackStyle.Light },
] as const;

const impact = (style: Haptics.ImpactFeedbackStyle): void => {
  void Haptics.impactAsync(style).catch(() => undefined);
};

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
  /** Подрыв мины у судьи: три затухающих толчка в такт взрыву плашки. */
  blast: () => void;
  /**
   * Нажатие любой кнопки (`HapticPressable`): самый лёгкий удар — палец
   * чувствует, что кнопка сработала, но это не событие игры. «Выбор» (`tick`)
   * на части Android-телефонов не ощущается вовсе, поэтому удар, а не он.
   */
  press: () => void;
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

  const blast = useCallback(() => {
    for (const pulse of BLAST_PULSES) {
      if (pulse.delayMs === 0) impact(pulse.style);
      else setTimeout(() => impact(pulse.style), pulse.delayMs);
    }
  }, []);

  const press = useCallback(() => impact(Haptics.ImpactFeedbackStyle.Light), []);

  return useMemo(
    () => ({ clash, tap, tick, miss, blast, press }),
    [clash, tap, tick, miss, blast, press],
  );
};
