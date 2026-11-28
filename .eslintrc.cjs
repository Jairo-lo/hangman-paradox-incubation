module.exports = {
  root: true,
  env: { es2022: true },
  parser: '@typescript-eslint/parser',
  parserOptions: { project: './tsconfig.json', tsconfigRootDir: __dirname },
  plugins: ['@typescript-eslint'],
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/strict-type-checked', 'prettier'],
  rules: { 'no-console': ['error', { allow: ['error'] }] },
  overrides: [
    {
      files: ['src/domain/**/*.ts'],
      rules: {
        'no-restricted-imports': [
          'error',
          { patterns: ['phaser', 'phaser/*', '**/phaser/**', '**/services/**'] },
        ],
      },
    },
  ],
};
