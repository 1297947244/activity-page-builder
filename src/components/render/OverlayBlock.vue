<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    text?: string
    height?: number
    fontSize?: number
    color?: string
    bgColor?: string
    bgOpacity?: number
    padding?: number
    radius?: number
    textAlign?: 'left' | 'center' | 'right'
  }>(),
  {
    text: '浮层文字说明',
    height: 0,
    fontSize: 16,
    color: '#ffffff',
    bgColor: '#0f172a',
    bgOpacity: 0.6,
    padding: 8,
    radius: 6,
    textAlign: 'left',
  },
)

const fontSizePx = computed(() => `${props.fontSize}px`)
const paddingPx = computed(() => `${props.padding}px`)
const radiusPx = computed(() => `${props.radius}px`)
const heightValue = computed(() => (props.height > 0 ? `${props.height}px` : 'auto'))

// 十六进制底色 + 不透明度合成 rgba,便于"半透明文字说明"叠在图片上
const background = computed(() => {
  const m = /^#([0-9a-f]{6})$/i.exec(props.bgColor)
  if (!m) return props.bgColor
  const int = parseInt(m[1], 16)
  const r = (int >> 16) & 255
  const g = (int >> 8) & 255
  const b = int & 255
  return `rgba(${r}, ${g}, ${b}, ${props.bgOpacity})`
})
</script>

<template>
  <div class="block-overlay">{{ text }}</div>
</template>

<style scoped lang="scss">
.block-overlay {
  box-sizing: border-box;
  width: 100%;
  height: v-bind(heightValue);
  padding: v-bind(paddingPx);
  font-size: v-bind(fontSizePx);
  color: v-bind(color);
  background-color: v-bind(background);
  border-radius: v-bind(radiusPx);
  text-align: v-bind(textAlign);
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
