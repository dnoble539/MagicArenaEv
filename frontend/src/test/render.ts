import ui from '@nuxt/ui/vue-plugin'
import { userEvent } from '@testing-library/user-event'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import type { Component } from 'vue'
import { defineComponent, h } from 'vue'
import { createMemoryHistory } from 'vue-router'
import { afterEach } from 'vitest'
import App from '@/App.vue'
import type { Locale } from '@/domain/locale'
import { createAppI18n } from '@/i18n'
import { createAppRouter } from '@/router'

enableAutoUnmount(afterEach)

interface RenderOptions {
  props?: Record<string, unknown>
  slots?: Record<string, string>
  locale?: Locale
}

/** Rendert eine Komponente mit Übersetzung, Router und Nuxt UI im echten `document`. */
export function render(component: Component, options: RenderOptions = {}) {
  const router = createAppRouter(createMemoryHistory())
  const wrapper = mount(component, {
    props: options.props ?? {},
    slots: options.slots ?? {},
    attachTo: document.body,
    global: { plugins: [createAppI18n(options.locale ?? 'de'), router, ui] },
  })
  return { wrapper, router, container: wrapper.element as HTMLElement, user: userEvent.setup() }
}

/** Rendert die ganze App unter einer Adresse und wartet die ersten Antworten ab. */
export async function renderApp(path: string, locale: Locale = 'de') {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  const wrapper = mount(App, {
    attachTo: document.body,
    global: { plugins: [createAppI18n(locale), router, ui] },
  })
  await flushPromises()
  return { wrapper, router, user: userEvent.setup() }
}

/** Führt ein Composable in einer Komponente aus und liefert dessen Rückgabewert. */
export function withSetup<T>(composable: () => T, options: Pick<RenderOptions, 'locale'> = {}): T {
  const results: T[] = []
  render(
    defineComponent(() => {
      results.push(composable())
      return () => h('div')
    }),
    options,
  )
  return results[0] as T
}
