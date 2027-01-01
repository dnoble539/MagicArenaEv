<script setup lang="ts">
import PlaceholderBar from '@/components/PlaceholderBar.vue'
</script>

<template>
  <div class="card flex min-h-[314px] flex-1 flex-col gap-4 p-6" aria-hidden="true">
    <PlaceholderBar class="h-6.5 w-[60%]" />
    <PlaceholderBar class="h-14 w-[75%]" />
    <PlaceholderBar class="h-8.5 w-[55%]" />
    <PlaceholderBar class="mt-auto h-5" />
    <PlaceholderBar class="h-5" />
  </div>
</template>
