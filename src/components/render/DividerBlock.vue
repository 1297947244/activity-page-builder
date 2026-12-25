<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    color?: string
    thickness?: number
    marginX?: number
    marginY?: number
  }>(),
  { color: '#e5e7eb', thickness: 1, marginX: 16, marginY: 16 },
)

const margin = computed(() => `${props.marginY}px ${props.marginX}px`)
const borderTop = computed(() => `${props.thickness}px solid ${props.color}`)
</script>

<template>
  <div class="block-divider" />
</template>

<style scoped lang="scss">
.block-divider {
  margin: v-bind(margin);
  border-top: v-bind(borderTop);
}
</style>
