const globals = require("globals");
const eslintPluginN = require("eslint-plugin-n");
const eslintConfigPrettier = require("eslint-config-prettier");

module.exports = [
  {
    ignores: [
      "node_modules/**",
      "daemon/**",
      "Masłobot/**",
      "coverage/**",
      "commands/*.mp3",
    ],
  },
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: globals.node,
    },
    plugins: {
      n: eslintPluginN,
    },
    rules: {
      "no-unused-vars": "warn",
      "no-undef": "error",
      "n/no-missing-require": "warn",
      "n/no-deprecated-api": "warn",
    },
  },
  eslintConfigPrettier,
];
