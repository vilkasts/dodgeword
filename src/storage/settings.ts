import { loadJson, saveJson } from './json-store';
import { StorageKeys } from './keys';

import { GameConfig } from '@/game';
import type { GameMode } from '@/game';

/**
 * Настройки приложения: то немногое, что переживает вечер (§14 запрещает
 * долгосрочные данные, но язык интерфейса и выбранный режим — не данные
 * игроков).
 *
 * Список языков повторяет локали `src/i18n/locales`, а не импортируется
 * оттуда: слой хранения знает только про `src/game` (ARCHITECTURE §3).
 */

const SETTINGS_VERSION = 1;

export type AppLanguage = 'ru' | 'en';

const LANGUAGES: readonly AppLanguage[] = ['ru', 'en'];
const GAME_MODES: readonly GameMode[] = ['EASY', 'NORMAL', 'HARDCORE'];

export type AppSettings = {
  /** null — язык устройства: i18n определяет его сам (§4 локализации). */
  language: AppLanguage | null;
  /** §3.1: режим выбирается на вечер; здесь — с чем открывается подготовка. */
  gameMode: GameMode;
  /** §14.1: единственная покупка `unlockAll` — открывает все дополнения сразу. */
  isAddonUnlocked: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  language: null,
  gameMode: GameConfig.gameMode,
  isAddonUnlocked: false,
};

const isSettings = (value: unknown): value is AppSettings => {
  if (typeof value !== 'object' || value === null) return false;

  const settings = value as Record<string, unknown>;
  const { language } = settings;

  return (
    (language === null || LANGUAGES.includes(language as AppLanguage)) &&
    GAME_MODES.includes(settings.gameMode as GameMode) &&
    typeof settings.isAddonUnlocked === 'boolean'
  );
};

/** Настроек нет или они повреждены — работаем с умолчаниями, а не падаем. */
export const loadSettings = async (): Promise<AppSettings> => {
  const stored = await loadJson(StorageKeys.settings, SETTINGS_VERSION, isSettings);

  return stored ?? DEFAULT_SETTINGS;
};

/**
 * Меняет часть настроек и возвращает получившиеся целиком: экрану настроек
 * не приходится собирать полный объект ради одного переключателя.
 */
export const updateSettings = async (patch: Partial<AppSettings>): Promise<AppSettings> => {
  const updated: AppSettings = { ...(await loadSettings()), ...patch };

  await saveJson(StorageKeys.settings, SETTINGS_VERSION, updated);

  return updated;
};
