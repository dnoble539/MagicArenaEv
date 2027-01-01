import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import prettier from 'eslint-config-prettier'
import vue from 'eslint-plugin-vue'
import a11y from 'eslint-plugin-vuejs-accessibility'
import type { Linter } from 'eslint'
import { globalIgnores } from 'eslint/config'

const message =
  'Abhängigkeiten zeigen nach innen: pages -> components -> composables -> api/domain.'
const layer = (files: string[], forbidden: string[]): Linter.Config => ({
  files,
  ignores: ['**/*.test.ts'],
  rules: {
    '@typescript-eslint/no-restricted-imports': [
      'error',
      { patterns: [{ group: forbidden, message }] },
    ],
  },
})

export default defineConfigWithVueTs(
  globalIgnores(['dist', 'coverage', 'test-results', 'playwright-report']),
  ...vue.configs['flat/recommended'],
  vueTsConfigs.strictTypeChecked,
  ...a11y.configs['flat/recommended'],
  prettier,
  {
    rules: {
      'vue/no-bare-strings-in-template': 'error',
      'vue/no-undef-components': 'error',
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
      'vue/define-props-declaration': 'error',
      'vue/define-emits-declaration': 'error',
      'vue/no-v-html': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // Im Betrieb unter http://….test fehlen diese APIs, im Entwicklungsserver nicht.
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.name='crypto'][property.name='randomUUID']",
          message: 'Nur in einem Secure Context verfügbar.',
        },
        {
          selector: "MemberExpression[object.name='navigator'][property.name='clipboard']",
          message: 'Nur in einem Secure Context verfügbar.',
        },
      ],
      'vuejs-accessibility/label-has-for': 'off',
      'vuejs-accessibility/form-control-has-label': 'error',
    },
  },
  layer(
    ['src/domain/**'],
    [
      'vue',
      'vue-*',
      '@nuxt/ui/*',
      '**/api/*',
      '**/composables/*',
      '**/components/*',
      '**/pages/*',
      '**/i18n/*',
    ],
  ),
  layer(
    ['src/api/**'],
    ['vue', 'vue-*', '**/composables/*', '**/components/*', '**/pages/*', '**/i18n/*'],
  ),
  layer(['src/composables/**', 'src/i18n/**'], ['**/components/*', '**/pages/*']),
  layer(['src/components/**'], ['**/pages/*']),
)
