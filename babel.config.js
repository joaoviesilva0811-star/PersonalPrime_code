module.exports = function (api) {
  api.cache(true);
  // babel-preset-expo já inclui o plugin do Reanimated/Worklets
  return { presets: ['babel-preset-expo'] };
};
