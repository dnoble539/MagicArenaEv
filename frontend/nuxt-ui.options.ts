import type { NuxtUIOptions } from '@nuxt/ui/vite'

const fieldTheme = {
  base: 'min-h-12 rounded-[10px] text-base aria-invalid:ring-2',
}

export const nuxtUiOptions: NuxtUIOptions = {
  autoImport: false,
  components: false,
  dts: false,
  colorMode: false,
  icon: { clientBundle: { scan: true } },
  ui: {
    colors: { primary: 'blue', neutral: 'slate' },
    button: {
      slots: { base: 'rounded-[10px] font-semibold justify-center' },
      variants: {
        size: {
          lg: { base: 'min-h-11 px-3.5 text-[15px] gap-2' },
          xl: { base: 'min-h-12 px-5 text-base gap-2', leadingIcon: 'size-5' },
        },
      },
      compoundVariants: [
        {
          color: 'primary',
          variant: 'solid',
          class:
            'hover:bg-primary-strong active:bg-primary-strong disabled:bg-primary-strong aria-disabled:bg-primary-strong',
        },
        {
          color: 'primary',
          variant: 'outline',
          class:
            'bg-default ring-accented text-primary-strong hover:bg-elevated active:bg-elevated',
        },
        { color: 'primary', variant: 'ghost', class: 'text-primary-strong hover:bg-elevated' },
      ],
      defaultVariants: { size: 'xl' },
    },
    input: { slots: fieldTheme, defaultVariants: { size: 'xl' } },
    select: {
      slots: {
        ...fieldTheme,
        // Dieselben Varianten wie in der Vorgabe, sonst gewinnt deren helles Blau.
        item: 'min-h-11 items-center data-highlighted:not-data-disabled:text-inverted data-highlighted:not-data-disabled:before:bg-primary',
        itemTrailingIcon: 'group-data-highlighted:text-inverted',
      },
      defaultVariants: { size: 'xl' },
    },
    formField: {
      slots: {
        label: 'text-[15px] font-semibold text-default',
        help: 'mt-1.5 text-sm text-muted',
        error: 'mt-1.5 text-[15px] font-medium text-error',
      },
    },
  },
}
