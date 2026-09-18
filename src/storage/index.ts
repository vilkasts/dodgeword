/**
 * Публичный вход слоя хранения. Экраны и store работают только с этими
 * функциями; AsyncStorage напрямую не трогает никто, кроме json-store.
 * session.ts (снимок партии для «Продолжить») появится вместе с типами
 * src/game — см. docs/PLAN.md, пункт 6.
 */
export { StorageKeys } from './keys';
export { getUsedWords, markWordsUsed, resetUsedWords } from './used-words';
