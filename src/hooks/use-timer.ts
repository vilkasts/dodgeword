import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Таймер экрана (§6): остаток считается от переданного момента истечения и
 * текущего `Date.now()`, а не накапливается счётчиком.
 *
 * Интервал здесь нужен только чтобы перерисовать экран — от того, сколько
 * раз он сработал, результат не зависит. Поэтому сворачивание приложения,
 * throttling таймеров в фоне и даже убийство процесса ничего не ломают:
 * после возврата остаток вычисляется заново (JUDGE-08, INV-07).
 *
 * Момент истечения приходит из `turnDeadlineAt` (§15); null означает, что
 * таймера нет — шторка не раскрыта или режим без таймера (INV-09).
 */

/** Шаг перерисовки: чаще незаметно глазу, реже — заметен рывок секунд. */
const TICK_MS = 250;
const MS_IN_SECOND = 1000;

export type TimerState = {
  remainingMs: number;
  /** Округление вверх: «1» висит, пока не истекла последняя секунда. */
  remainingSec: number;
  isExpired: boolean;
};

export type UseTimerInput = {
  deadlineAt: number | null;
  /** Вызывается один раз при переходе через дедлайн. */
  onExpire?: () => void;
  /**
   * Отметка паузы партии (правила 1.23): пока она есть, остаток считается от
   * неё, а не от «сейчас», — таймер стоит и истечь не может. После снятия
   * паузы дедлайн приходит уже сдвинутым, и остаток тот же.
   */
  frozenAt?: number | null;
};

const IDLE: TimerState = { remainingMs: 0, remainingSec: 0, isExpired: false };

export const useTimer = ({ deadlineAt, onExpire, frozenAt = null }: UseTimerInput): TimerState => {
  const [now, setNow] = useState(() => Date.now());
  const hasFiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    hasFiredRef.current = false;

    if (deadlineAt === null) return;

    const tick = (): void => setNow(Date.now());

    tick();
    const interval = setInterval(tick, TICK_MS);
    // Возврат из фона: интервал там мог не срабатывать, а время шло.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [deadlineAt]);

  const remainingMs = deadlineAt === null ? 0 : Math.max(0, deadlineAt - (frozenAt ?? now));
  const isExpired = deadlineAt !== null && remainingMs === 0;

  useEffect(() => {
    if (!isExpired || hasFiredRef.current) return;

    hasFiredRef.current = true;
    onExpireRef.current?.();
  }, [isExpired]);

  if (deadlineAt === null) return IDLE;

  return {
    remainingMs,
    remainingSec: Math.ceil(remainingMs / MS_IN_SECOND),
    isExpired,
  };
};
