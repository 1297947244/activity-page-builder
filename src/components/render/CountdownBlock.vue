<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    endTime?: number
    label?: string
    bgColor?: string
    color?: string
    fontSize?: number
    marginX?: number
    marginY?: number
  }>(),
  {
    endTime: 0,
    label: '活动剩余时间',
    bgColor: '#1f2937',
    color: '#ffffff',
    fontSize: 16,
    marginX: 16,
    marginY: 12,
  },
)

const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  timer = setInterval(() => {
    now.value = Date.now()
  }, 1000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})

const remaining = computed(() => Math.max(0, Number(props.endTime) - now.value))

const parts = computed(() => {
  const total = Math.floor(remaining.value / 1000)
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  }
})

const pad = (n: number) => String(n).padStart(2, '0')

const fontSizePx = computed(() => `${props.fontSize}px`)
const marginXPx = computed(() => `${props.marginX}px`)
const marginYPx = computed(() => `${props.marginY}px`)
</script>

<template>
  <div class="block-countdown-wrap">
    <div class="block-countdown">
      <div v-if="label" class="block-countdown__label">{{ label }}</div>
      <div class="block-countdown__cells">
        <div v-if="parts.days > 0" class="cell">
          <span>{{ parts.days }}</span><em>天</em>
        </div>
        <div class="cell"><span>{{ pad(parts.hours) }}</span><em>时</em></div>
        <div class="cell"><span>{{ pad(parts.minutes) }}</span><em>分</em></div>
        <div class="cell"><span>{{ pad(parts.seconds) }}</span><em>秒</em></div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.block-countdown-wrap {
  padding: v-bind(marginYPx) v-bind(marginXPx);
}

.block-countdown {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-radius: 12px;
  background: v-bind(bgColor);
  color: v-bind(color);
  font-size: v-bind(fontSizePx);

  &__label {
    font-size: 0.85em;
    opacity: 0.75;
  }

  &__cells {
    display: flex;
    align-items: center;
    gap: 10px;

    .cell {
      display: flex;
      align-items: baseline;
      gap: 2px;
      padding: 6px 10px;
      background: rgba(255, 255, 255, 0.12);
      border-radius: 8px;
      font-variant-numeric: tabular-nums;

      span {
        font-size: 1.4em;
        font-weight: 700;
      }

      em {
        font-size: 0.7em;
        font-style: normal;
        opacity: 0.75;
      }
    }
  }
}
</style>
