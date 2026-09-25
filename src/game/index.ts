/**
 * Публичный вход модуля правил (ARCHITECTURE §3): экраны и store работают
 * только с ним и не импортируют внутренние файлы.
 *
 * Весь модуль — чистые функции без React, react-native, expo и хранилища.
 * Недетерминизм инъецируется: `random` и `now` приходят аргументами.
 */

export * from './config';
export * from './content-locks';
export * from './evening-titles';
export * from './final';
export * from './types';

export * from './game-flow';
export * from './invariants';
export * from './name-lists';
export * from './names';
export * from './scoring';
export * from './list-order';
export * from './shop';
export * from './mines';
export * from './pause';
export * from './turn-machine';
export * from './word-packs';
export * from './word-selection';
