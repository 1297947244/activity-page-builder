<script setup lang="ts">
import { computed } from 'vue'
import { PLACEHOLDER_IMG } from '../../editor/defaults'

const props = withDefaults(
  defineProps<{
    src?: string
    fit?: 'cover' | 'contain' | 'fill'
    height?: number
    radius?: number
    marginX?: number
  }>(),
  { src: '', fit: 'cover', height: 200, radius: 8, marginX: 16 },
)

const heightPx = computed(() => `${props.height}px`)
const radiusPx = computed(() => `${props.radius}px`)
const marginXPx = computed(() => `${props.marginX}px`)
</script>

<template>
  <div class="block-image">
    <img class="block-image__img" :src="src || PLACEHOLDER_IMG" alt="" />
  </div>
</template>

<style scoped lang="scss">
.block-image {
  padding: 0 v-bind(marginXPx);

  &__img {
    display: block;
    width: 100%;
    height: v-bind(heightPx);
    border-radius: v-bind(radiusPx);
    object-fit: v-bind(fit);
  }
}
</style>
