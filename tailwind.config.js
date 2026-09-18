// Единственное место дизайн-токенов (ARCHITECTURE §1 п.4).
// Значения — из DESIGN.md «Палитра»/«Компоненты» и слепка макетов docs/design/mockups/.
const ink = '#35281D';

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        butter: '#FFF6E4', // фон экранов
        card: '#FFFFFF', // карточки и поля
        peach: '#FFE8C2', // чипы, акцентные подложки
        cream: '#FFF1D0', // выделенные карточки
        ink, // текст, обводки, тени-«наклейки»
        cocoa: '#6F5B4A', // вторичный текст
        sand: '#B49A7F', // задизейбленное, пунктир
        honey: '#FFC532', // главные кнопки, заслонка
        tomato: '#E8503A', // ТОЛЬКО бомбы, таймеры, опасность
        'tomato-deep': '#C9432F', // текст опасности на светлом
        leaf: '#7FD68B', // успех
        'leaf-deep': '#2E7D3A', // текст успеха на светлом
        'leaf-bg': '#DDF3D9', // подложка плюсов к счёту
        blast: '#FFDDD3', // подложка опасности
      },
      fontFamily: {
        // Имена — как регистрирует expo-font (@expo-google-fonts, PLAN 1.2)
        display: ['Comfortaa_700Bold'],
        body: ['Nunito_600SemiBold'],
        'body-bold': ['Nunito_700Bold'],
        'body-extrabold': ['Nunito_800ExtraBold'],
      },
      fontSize: {
        // Дисплейная шкала Comfortaa 42/28/20 (DESIGN.md «Шрифты»);
        // обычный текст — стандартные text-sm/base (14/16)
        'display-lg': ['42px', { lineHeight: '48px' }], // загаданное слово, таймер
        'display-md': ['28px', { lineHeight: '34px' }], // счёт, заголовки экранов
        'display-sm': ['20px', { lineHeight: '26px' }], // подзаголовки
        label: ['12px', { lineHeight: '16px', letterSpacing: '1px' }], // ярлыки-капс
      },
      borderRadius: {
        input: '14px', // поля ввода
        btn: '18px', // кнопки (16–20; чаще 16 = rounded-2xl и 18)
        card: '20px', // карточки
        'card-lg': '22px', // выделенные карточки
      },
      borderWidth: {
        1.5: '1.5px', // чипы
        3: '3px', // выделенные карточки
      },
      boxShadow: {
        // Жёсткие офсетные тени-«наклейки», без размытия
        'sticker-sm': `2px 2px 0 ${ink}`,
        sticker: `3px 3px 0 ${ink}`, // карточки
        'sticker-lg': `4px 4px 0 ${ink}`, // кнопки, выделенные карточки
        'sticker-xl': `5px 5px 0 ${ink}`, // крупные акценты
      },
    },
  },
  plugins: [],
};
