import js from '@eslint/js'
import boundaries from 'eslint-plugin-boundaries'
import prettier from 'eslint-config-prettier'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

// Frontend layer matrix from SDD/ARCHITECTURE.md (Arch frontend):
// app -> features/shared/styles; features -> own files, other features through
// their index.ts, shared; shared/ui -> shared/ui and shared/core lib only;
// shared/core -> shared/core; styles -> styles.
const frontendPolicies = [
  {
    from: { element: { type: 'app' } },
    allow: { to: { element: { type: 'features' } } },
  },
  {
    from: { element: { type: 'app' } },
    allow: { to: { element: { type: 'shared-ui' } } },
  },
  {
    from: { element: { type: 'app' } },
    allow: { to: { element: { type: 'shared-core' } } },
  },
  {
    from: { element: { type: 'app' } },
    allow: { to: { element: { type: 'styles' } } },
  },
  {
    // A feature may import any of its own files.
    from: { element: { type: 'features' } },
    allow: {
      to: {
        element: {
          type: 'features',
          captured: { feature: '{{ from.element.captured.feature }}' },
        },
      },
    },
  },
  {
    // Other features are reachable only through their public index.ts.
    from: { element: { type: 'features' } },
    allow: {
      to: {
        element: { type: 'features', fileInternalPath: 'index.ts' },
      },
    },
  },
  {
    from: { element: { type: 'features' } },
    allow: { to: { element: { type: 'shared-ui' } } },
  },
  {
    from: { element: { type: 'features' } },
    allow: { to: { element: { type: 'shared-core' } } },
  },
  {
    // shadcn primitives may depend on each other and on shared/core lib.
    from: { element: { type: 'shared-ui' } },
    allow: { to: { element: { type: 'shared-ui' } } },
  },
  {
    from: { element: { type: 'shared-ui' } },
    allow: {
      to: {
        element: { type: 'shared-core', fileInternalPath: 'lib/**' },
      },
    },
  },
  {
    from: { element: { type: 'shared-core' } },
    allow: { to: { element: { type: 'shared-core' } } },
  },
  {
    from: { element: { type: 'styles' } },
    allow: { to: { element: { type: 'styles' } } },
  },
]

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      prettier,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      boundaries,
    },
    settings: {
      'import/resolver': {
        node: { extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'] },
      },
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app' },
        {
          type: 'features',
          pattern: 'src/features/*',
          capture: ['feature'],
        },
        { type: 'shared-ui', pattern: 'src/shared/ui' },
        { type: 'shared-core', pattern: 'src/shared' },
        { type: 'styles', pattern: 'src/styles' },
      ],
      'boundaries/files': [
        { pattern: '**/*.test.{ts,tsx}', category: 'test' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: frontendPolicies,
        },
      ],
    },
  },
])
