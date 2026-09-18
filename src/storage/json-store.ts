import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Версионированные JSON-хелперы поверх AsyncStorage — единственный способ
 * чтения/записи в этом слое. Версия и type guard защищают от чужого формата:
 * после обновления приложения устаревший снимок молча отбрасывается
 * (теряется только «Продолжить партию» — это осознанно дешевле миграций).
 */

type VersionedEnvelope<T> = {
  version: number;
  payload: T;
};

const isEnvelope = (value: unknown): value is VersionedEnvelope<unknown> =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { version?: unknown }).version === 'number' &&
  'payload' in value;

export const saveJson = async <T>(key: string, version: number, payload: T): Promise<void> => {
  const envelope: VersionedEnvelope<T> = { version, payload };
  await AsyncStorage.setItem(key, JSON.stringify(envelope));
};

export const loadJson = async <T>(
  key: string,
  version: number,
  isPayload: (value: unknown) => value is T,
): Promise<T | null> => {
  const raw = await AsyncStorage.getItem(key);
  if (raw === null) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isEnvelope(parsed) || parsed.version !== version || !isPayload(parsed.payload)) {
      return null;
    }
    return parsed.payload;
  } catch {
    // Повреждённое значение равносильно отсутствующему: хранилище — кэш
    // удобств, а не источник истины, падать из-за него нельзя.
    return null;
  }
};

export const removeJson = async (key: string): Promise<void> => {
  await AsyncStorage.removeItem(key);
};
