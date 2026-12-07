import babelParser from '@babel/eslint-parser';
import stylistic from '@stylistic/eslint-plugin';

export default [
  {
    files: ['src/**/*.ts', 'vite.config.ts'],
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {
          babelrc: false,
          configFile: false,
          plugins: ['@babel/plugin-syntax-typescript'],
        },
      },
    },
    plugins: { '@stylistic': stylistic },
    rules: {
      '@stylistic/semi': ['error', 'always'],
      '@stylistic/member-delimiter-style': ['error', {
        multiline: { delimiter: 'semi', requireLast: true },
        singleline: { delimiter: 'semi', requireLast: false },
      }],
      'no-debugger': 'error',
      'no-unreachable': 'error',
    },
  },
];
