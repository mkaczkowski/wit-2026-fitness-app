// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const { withNativewind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// inlineRem: 16 is required — RNR spacing math assumes a 16px rem base.
// typescriptEnvPath keeps the generated ambient types under src/ per our layout.
module.exports = withNativewind(config, {
  input: './src/global.css',
  inlineRem: 16,
  typescriptEnvPath: 'src/nativewind-env.d.ts',
});
