/// <reference types="nativewind/types" />

// Тот же declare есть в expo/types, но он подключается через генерируемый
// expo-env.d.ts (в .gitignore) — без этой строки typecheck падает на чистом клоне.
declare module '*.css';
