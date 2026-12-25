<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { PLACEHOLDER_IMG } from '../../editor/defaults'

const props = withDefaults(
  defineProps<{
    images?: string[]
    height?: number
    interval?: number
    radius?: number
    marginX?: number
  }>(),
  { images: () => [], height: 200, interval: 3000, radius: 8, marginX: 16 },
)

const list = computed(() =>
  props.images && props.images.length ? props.images : [PLACEHOLDER_IMG],
)
const index = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

const heightPx = computed(() => `${props.height}px`)
const radiusPx = computed(() => `${props.radius}px`)
const marginXPx = computed(() => `${props.marginX}px`)
const translate = computed(() => `translateX(-${index.value * 100}%)`)

function stop(): void {
  if (timer !== null) {
    clearInterval(timer)
    timer = null
  }
}

function start(): void {
  stop()
  if (list.value.length < 2 || props.interval <= 0) return
  timer = setInterval(() => {
    index.value = (index.value + 1) % list.value.length
  }, props.interval)
}

watch(
  list,
  () => {
    if (index.value >= list.value.length) index.value = 0
    start()
  },
  { immediate: true },
)
watch(() => props.interval, start)
onBeforeUnmount(stop)
</script>

<template>
  <div class="block-carousel-wrap">
    <div class="block-carousel">
      <div class="block-carousel__track">
        <img v-for="(img, i) in list" :key="i" :src="img" alt="" />
      </div>
      <div v-if="list.length > 1" class="block-carousel__dots">
        <span
          v-for="(img, i) in list"
          :key="i"
          :class="{ active: i === index }"
          @click="index = i"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.block-carousel-wrap {
  padding: 0 v-bind(marginXPx);
}

.block-carousel {
  position: relative;
  overflow: hidden;
  height: v-bind(heightPx);
  border-radius: v-bind(radiusPx);
}

.block-carousel__track {
  display: flex;
  height: 100%;
  transform: v-bind(translate);
  transition: transform 0.4s ease;

  img {
    flex: 0 0 100%;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.block-carousel__dots {
  position: absolute;
  left: 50%;
  bottom: 10px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;

  span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.55);
    cursor: pointer;
    transition: width 0.2s, background 0.2s;

    &.active {
      width: 14px;
      border-radius: 3px;
      background: #ffffff;
    }
  }
}
</style>
