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
        fog: '#CFC9C2', // плёнка-спойлер: ничего не означает, просто закрывает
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
        // Промежуточные размеры борда Style, которых нет в шкале Tailwind
        'body-sm': ['13px', { lineHeight: '18px' }], // чипы
        'body-md': ['15px', { lineHeight: '20px' }], // ghost-кнопки
        'body-lg': ['17px', { lineHeight: '22px' }], // кнопка-мина судьи
        'body-xl': ['20px', { lineHeight: '26px' }], // фраза-проверка под плёнкой-спойлером
      },
      spacing: {
        // Дробные шаги шкалы (×4px), которых нет по умолчанию
        0.75: '3px', // офсет тени карточек
        3.25: '13px', // боковые поля чипов
        3.75: '15px', // поле выделенной карточки: компенсирует обводку 3px по вертикали
        4.75: '19px', // то же по горизонтали — содержимое не съезжает при выделении
        11.5: '46px', // высота поля ввода
      },
      width: {
        '9/10': '90%', // ширина плёнки-спойлера; дробей с десятыми в шкале нет
      },
      borderRadius: {
        input: '14px', // поля ввода
        'btn-sm': '16px', // ghost-кнопки, кнопка-мина
        btn: '20px', // главные кнопки
        card: '20px', // карточки
        'card-lg': '22px', // выделенные карточки
      },
      borderWidth: {
        1.5: '1.5px', // чипы
        3: '3px', // выделенные карточки
      },
      // Токенов тени здесь нет намеренно: NativeWind выбрасывает из box-shadow
      // смещение (остаются только цвет и радиус), поэтому жёсткая тень-«наклейка»
      // рисуется слоем-подложкой bg-ink со сдвигом translate-*.
    },
  },
  plugins: [],
};
