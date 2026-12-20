import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['scripts/**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['scripts/browser-evaluation-studio.mjs','scripts/browser-training-studio.mjs','scripts/browser-dataset-studio.mjs','scripts/browser-platform-workflow.mjs','scripts/browser-clustering-production.mjs','scripts/browser-training-workflow.mjs','scripts/browser-evaluation-workflow.mjs', 'scripts/browser-persistence-workflow.mjs','scripts/browser-startup-workflow.mjs','scripts/browser-architecture-workflow.mjs','scripts/browser-projects-workflow.mjs','scripts/browser-tabular-workflow.mjs','scripts/browser-tabular-recovery.mjs','scripts/browser-tabular-benchmark.mjs','scripts/browser-tabular-production.mjs','scripts/browser-nlp-benchmark.mjs','scripts/browser-nlp-recovery.mjs','scripts/browser-nlp-production.mjs','scripts/browser-clustering-recovery.mjs','scripts/browser-clustering-benchmark.mjs','scripts/browser-clustering-workflow.mjs','scripts/browser-nlp-workflow.mjs','scripts/browser-regression-workflow.mjs','scripts/browser-regression-recovery.mjs','scripts/browser-regression-benchmark.mjs','scripts/browser-regression-production.mjs'],
    languageOptions: { globals: globals.browser },
  },
  {files:['scripts/browser-redesign.mjs','scripts/browser-playground.mjs'],languageOptions:{globals:globals.browser}},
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
])
