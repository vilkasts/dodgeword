// Единственное место, где значения палитры живут вне tailwind.config.js:
// react-native-svg не принимает классы NativeWind, а stroke/fill нужны
// значениями. Менять только вместе с токенами в tailwind.config.js.
export const SVG_COLORS = {
  ink: '#35281D', // обводка обычных иконок (DESIGN.md)
  card: '#FFFFFF', // заливка иконок поверх фона экрана
  tomato: '#E8503A', // бомбы и всё опасное
} as const;
