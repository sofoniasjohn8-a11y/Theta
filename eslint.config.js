// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // `set-state-in-effect` rejects the standard fetch-on-mount pattern
    // (call an async loader in useEffect, setState when it resolves),
    // which this app's list and detail screens legitimately use.
    rules: {
      'react-hooks/set-state-in-effect': 'off',
    },
  },
]);
