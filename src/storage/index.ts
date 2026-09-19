/**
 * Публичный вход слоя хранения. Экраны и store работают только с этими
 * функциями; AsyncStorage напрямую не трогает никто, кроме json-store.
 */
export { StorageKeys } from './keys';
export { clearSession, loadSession, saveSession } from './session';
export { DEFAULT_SETTINGS, loadSettings, updateSettings } from './settings';
export type { AppLanguage, AppSettings } from './settings';
export { getUsedWords, markWordsUsed, resetUsedWords } from './used-words';
