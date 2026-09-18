/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Семантические токены — единственное место, где живут цвета.
      // Экраны используют bg-surface / text-danger и т.п., никаких hex в коде.
      colors: {
        background: '#101014',
        surface: '#1b1b21',
        'surface-raised': '#26262e',
        primary: {
          DEFAULT: '#7c6cf6',
          pressed: '#6a5ae0',
        },
        accent: '#f6c86c',
        danger: '#f66c7c',
        success: '#6cf6a8',
        muted: '#8a8a96',
        foreground: '#f2f2f6',
      },
      fontSize: {
        // Загаданное слово и таймер — самые крупные элементы игры
        word: ['40px', { lineHeight: '48px', fontWeight: '700' }],
        timer: ['64px', { lineHeight: '68px', fontWeight: '800' }],
      },
    },
  },
  plugins: [],
};