<script setup lang="ts">
import RecordPips from './RecordPips.vue'

defineProps<{ count: number; kind: 'win' | 'loss'; pipsClass?: string }>()
</script>

<template>
  <span class="inline-flex items-center gap-2.5">
    <span class="font-semibold tabular-nums">{{ count }}</span>
    <RecordPips :count="count" :kind="kind" :class="pipsClass" />
  </span>
</template>
