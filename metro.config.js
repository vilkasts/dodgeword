const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// inlineRem: макеты нарисованы в CSS-пикселях (rem = 16), а NativeWind по
// умолчанию считает rem = 14 — тогда вся стандартная шкала Tailwind (h-14,
// text-base, px-4) выходит на 12.5% мельче борда Style.
module.exports = withNativeWind(config, { input: './src/global.css', inlineRem: 16 });
