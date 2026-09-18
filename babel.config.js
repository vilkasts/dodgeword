module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      // jsxImportSource: NativeWind подменяет jsx-рантайм, чтобы className
      // компилировался в стили без обёрток в рантайме
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};