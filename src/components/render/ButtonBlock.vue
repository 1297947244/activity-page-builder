<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    text?: string
    href?: string
    bgColor?: string
    color?: string
    height?: number
    radius?: number
    fontSize?: number
    marginX?: number
    marginY?: number
  }>(),
  {
    text: '立即参与',
    href: '',
    bgColor: '#ff5a3c',
    color: '#ffffff',
    height: 44,
    radius: 22,
    fontSize: 16,
    marginX: 16,
    marginY: 12,
  },
)

const heightPx = computed(() => `${props.height}px`)
const radiusPx = computed(() => `${props.radius}px`)
const fontSizePx = computed(() => `${props.fontSize}px`)
const marginXPx = computed(() => `${props.marginX}px`)
const marginYPx = computed(() => `${props.marginY}px`)
</script>

<template>
  <div class="block-button-wrap">
    <a class="block-button" :href="href || undefined">{{ text }}</a>
  </div>
</template>

<style scoped lang="scss">
.block-button-wrap {
  padding: v-bind(marginYPx) v-bind(marginXPx);
}

.block-button {
  display: block;
  text-align: center;
  text-decoration: none;
  font-weight: 600;
  height: v-bind(heightPx);
  line-height: v-bind(heightPx);
  font-size: v-bind(fontSizePx);
  color: v-bind(color);
  background: v-bind(bgColor);
  border-radius: v-bind(radiusPx);
  transition: opacity 0.15s;

  &:active {
    opacity: 0.85;
  }
}
</style>
