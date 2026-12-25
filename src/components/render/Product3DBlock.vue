<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Product3DHandle, Product3DOptions } from './product3d/scene'

const props = defineProps<{
  preset?: string
  color?: string
  src?: string
  height?: number
  radius?: number
  marginX?: number
  autoRotate?: number
  autoRotateSpeed?: number
  bgColor?: string
}>()

const host = ref<HTMLDivElement | null>(null)
const status = ref<'loading' | 'ready' | 'error'>('loading')

let handle: Product3DHandle | null = null
let unmounted = false

const boxStyle = computed(() => ({
  height: `${typeof props.height === 'number' ? props.height : 260}px`,
  marginLeft: `${typeof props.marginX === 'number' ? props.marginX : 16}px`,
  marginRight: `${typeof props.marginX === 'number' ? props.marginX : 16}px`,
  borderRadius: `${typeof props.radius === 'number' ? props.radius : 12}px`,
  backgroundColor: props.bgColor && props.bgColor !== 'transparent' ? props.bgColor : 'transparent',
}))

function sceneOptions(): Product3DOptions {
  return {
    preset: props.preset === 'bottle' ? 'bottle' : 'speaker',
    color: props.color || '#3b82f6',
    src: props.src || '',
    autoRotate: Number(props.autoRotate ?? 1) !== 0,
    autoRotateSpeed: Number(props.autoRotateSpeed ?? 1.2) || 1.2,
  }
}

onMounted(async () => {
  try {
    // 动态导入：three.js 只在出现 3D 组件时才下载，首屏零开销
    const { mountProduct3D } = await import('./product3d/scene')
    if (unmounted || !host.value) return
    handle = mountProduct3D(host.value, sceneOptions())
    status.value = 'ready'
  } catch {
    status.value = 'error'
  }
})

watch(
  () => [props.preset, props.color, props.src, props.autoRotate, props.autoRotateSpeed],
  () => handle?.update(sceneOptions()),
)

onBeforeUnmount(() => {
  unmounted = true
  handle?.dispose()
  handle = null
})
</script>

<template>
  <div class="product3d" :style="boxStyle">
    <div ref="host" class="product3d-canvas" />
    <p v-if="status === 'loading'" class="product3d-tip">3D 加载中…</p>
    <p v-else-if="status === 'error'" class="product3d-tip">
      当前环境不支持 3D 渲染，请更换浏览器查看
    </p>
    <p v-else class="product3d-hint">拖拽旋转 · 滚轮缩放</p>
  </div>
</template>

<style scoped>
.product3d {
  position: relative;
  overflow: hidden;
  touch-action: pan-y;
}

.product3d-canvas {
  position: absolute;
  inset: 0;
}

.product3d-tip,
.product3d-hint {
  position: absolute;
  left: 0;
  right: 0;
  margin: 0;
  text-align: center;
  font-size: 12px;
  pointer-events: none;
}

.product3d-tip {
  top: 50%;
  transform: translateY(-50%);
  color: #9aa5b4;
}

.product3d-hint {
  bottom: 10px;
  color: rgba(100, 116, 139, 0.8);
}
</style>
