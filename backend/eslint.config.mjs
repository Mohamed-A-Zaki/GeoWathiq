// @ts-check
import eslint from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Backend layer matrix from SDD/ARCHITECTURE.md (Arch backend):
// controller -> service; service -> data access; common/config are shared.
// A module may import another module only through its exported service, never
// its entities or data access directly.
const backendPolicies = [
  {
    // Files of the same module may import each other.
    from: { element: { type: 'module' } },
    allow: {
      to: {
        element: {
          type: 'module',
          captured: { module: '{{ from.element.captured.module }}' },
        },
      },
    },
  },
  {
    // Cross-module imports go through the exported service only.
    from: { element: { type: 'module' } },
    allow: {
      to: {
        element: { type: 'module' },
        file: { categories: 'service' },
      },
    },
  },
  {
    // A Nest module imports another module's module file to consume its
    // exported service (ARCH-006); this is wiring, not data access.
    from: {
      element: { type: 'module' },
      file: { categories: 'nest-module' },
    },
    allow: {
      to: {
        element: { type: 'module' },
        file: { categories: 'nest-module' },
      },
    },
  },
  {
    // Modules may use shared infrastructure helpers.
    from: { element: { type: 'module' } },
    allow: { to: { element: { type: 'common' } } },
  },
  {
    from: { element: { type: 'module' } },
    allow: { to: { element: { type: 'config' } } },
  },
  {
    // common must not import controllers, services, or data access.
    from: { element: { type: 'common' } },
    allow: { to: { element: { type: 'common' } } },
  },
  {
    from: { element: { type: 'common' } },
    allow: { to: { element: { type: 'config' } } },
  },
  {
    from: { element: { type: 'config' } },
    allow: { to: { element: { type: 'config' } } },
  },
  {
    // health is the public liveness module; it may use shared common helpers
    // and configuration but never feature modules.
    from: { element: { type: 'health' } },
    allow: { to: { element: { type: 'health' } } },
  },
  {
    from: { element: { type: 'health' } },
    allow: { to: { element: { type: 'common' } } },
  },
  {
    from: { element: { type: 'health' } },
    allow: { to: { element: { type: 'config' } } },
  },
  {
    // database owns migrations/seeds and may read entities, never services.
    from: { element: { type: 'database' } },
    allow: { to: { element: { type: 'database' } } },
  },
  {
    from: { element: { type: 'database' } },
    allow: { to: { element: { type: 'config' } } },
  },
  {
    // Setup/demo seeds reuse shared validation rules, the KSA boundary check,
    // and photo validation helpers (TASK-010); services remain forbidden.
    from: { element: { type: 'database' } },
    allow: { to: { element: { type: 'common' } } },
  },
  {
    from: { element: { type: 'database' } },
    allow: {
      to: {
        element: { type: 'module' },
        file: { categories: 'entity' },
      },
    },
  },
];

export default tseslint.config(
  {
    ignores: ['eslint.config.mjs', 'dist/**'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'warn',
      'prettier/prettier': ['error', { endOfLine: 'auto' }],
    },
  },
  {
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        node: { extensions: ['.ts', '.js', '.json'] },
      },
      'boundaries/elements': [
        {
          type: 'module',
          pattern: 'src/modules/*',
          capture: ['module'],
        },
        { type: 'common', pattern: 'src/common' },
        { type: 'config', pattern: 'src/config' },
        { type: 'database', pattern: 'src/database' },
        { type: 'health', pattern: 'src/health' },
      ],
      'boundaries/files': [
        {
          pattern: '**/modules/**/*.controller.ts',
          category: 'controller',
        },
        { pattern: '**/modules/**/*.service.ts', category: 'service' },
        { pattern: '**/modules/**/*.module.ts', category: 'nest-module' },
        {
          pattern: '**/modules/**/entities/**/*.entity.ts',
          category: 'entity',
        },
        { pattern: '**/modules/**/dto/**/*.dto.ts', category: 'dto' },
        {
          pattern: '**/modules/**/data-access/**/*.ts',
          category: 'data-access',
        },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: backendPolicies,
        },
      ],
    },
  },
);
