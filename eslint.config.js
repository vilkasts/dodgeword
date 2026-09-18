const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', '.expo/*'],
  },
  {
    // Правила игры (src/game) обязаны оставаться чистыми: без React,
    // без react-native, без хранилища. Это то, что делает их тестируемыми
    // в обычном Node без эмулятора.
    files: ['src/game/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['react', 'react-native', 'expo*', '@/storage/*', '@/store/*'], message: 'src/game должен остаться чистой логикой без платформенных зависимостей.' },
          ],
        },
      ],
    },
  },
]);