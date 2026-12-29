import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // Root Node configuration and Vite plugins, not browser code.
    files: ['vite.config.ts', 'csp.ts', 'csp.test.ts'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    // Domain logic is pure TypeScript: no React, Mantine, DOM or UI/lib imports.
    files: ['src/domain/**/*.ts'],
    ignores: ['src/domain/**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react',
                'react-*',
                '@mantine/*',
                '@/*',
                '**/components/*',
                '**/hooks/*',
                '**/lib/*',
              ],
              message:
                'src/domain/** must stay pure TypeScript with no React, Mantine, or UI/lib imports.',
            },
          ],
        },
      ],
    },
  },
  {
    // Component tests must render through @/test/render so the real theme and colour scheme apply.
    files: ['src/**/*.test.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@testing-library/react',
              importNames: ['render'],
              message: 'Use render from @/test/render instead of bare @testing-library/react.',
            },
          ],
        },
      ],
    },
  },
  {
    // Node scripts (the build check), not browser code.
    files: ['scripts/**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
  },
])
