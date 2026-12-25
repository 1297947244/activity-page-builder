<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    content?: string
    fontSize?: number
    color?: string
    fontWeight?: string | number
    textAlign?: 'left' | 'center' | 'right'
    lineHeight?: number
    padding?: number
    backgroundColor?: string
  }>(),
  {
    content: '',
    fontSize: 16,
    color: '#333333',
    fontWeight: 'normal',
    textAlign: 'left',
    lineHeight: 1.6,
    padding: 16,
    backgroundColor: 'transparent',
  },
)

const fontSizePx = computed(() => `${props.fontSize}px`)
const paddingPx = computed(() => `${props.padding}px`)
</script>

<template>
  <div class="block-text">{{ content }}</div>
</template>

<style scoped lang="scss">
.block-text {
  white-space: pre-wrap;
  word-break: break-word;
  font-size: v-bind(fontSizePx);
  color: v-bind(color);
  font-weight: v-bind(fontWeight);
  text-align: v-bind(textAlign);
  line-height: v-bind(lineHeight);
  padding: v-bind(paddingPx);
  background-color: v-bind(backgroundColor);
}
</style>
