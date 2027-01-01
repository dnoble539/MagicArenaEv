<script setup lang="ts">
import PlaceholderBar from '@/components/PlaceholderBar.vue'

const BAR_HEIGHTS = ['46%', '62%', '58%', '48%', '36%', '26%', '18%', '30%']
</script>

<template>
  <div class="card flex min-w-0 flex-[2_1_480px] flex-col gap-6 p-6" aria-hidden="true">
    <PlaceholderBar class="h-6.5 w-[50%]" />
    <div class="flex min-h-[340px] flex-1 gap-[6%] px-4">
      <div v-for="height in BAR_HEIGHTS" :key="height" class="relative flex-1">
        <PlaceholderBar
          class="absolute inset-x-0 bottom-0 rounded-t-[4px] rounded-b-none"
          :style="{ height }"
        />
      </div>
    </div>
  </div>
</template>
