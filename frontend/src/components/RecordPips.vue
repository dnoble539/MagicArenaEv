<script setup lang="ts">
/** Bilanz-Punkte: gefüllte Punkte für Siege, Kreuze für Niederlagen. Reine Dekoration. */
defineProps<{ count: number; kind: 'win' | 'loss'; of?: number }>()
</script>

<template>
  <span class="inline-flex flex-wrap gap-[3px]" aria-hidden="true">
    <svg v-for="n in of ?? count" :key="n" viewBox="0 0 8 8" class="size-2">
      <path
        v-if="kind === 'loss'"
        d="M1.2 1.2l5.6 5.6M6.8 1.2L1.2 6.8"
        class="stroke-(--ui-text-muted)"
        stroke-width="1.6"
        stroke-linecap="round"
      />
      <circle v-else-if="n <= count" cx="4" cy="4" r="4" class="fill-primary" />
      <circle
        v-else
        cx="4"
        cy="4"
        r="3.3"
        fill="none"
        class="stroke-(--ui-border-accented)"
        stroke-width="1.2"
      />
    </svg>
  </span>
</template>
