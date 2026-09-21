// Звуковые файлы игры импортируются как обычные модули (`import elevator from
// '@/assets/music/elevator.m4a'`), а Metro подменяет их числовым id ассета.
// Своё объявление нужно по той же причине, что и `*.css` в nativewind-env.d.ts:
// у expo такого declare нет вовсе, и без строки ниже typecheck падает на импорте.
declare module '*.m4a' {
  const assetId: number;
  export default assetId;
}
