<script setup lang="ts">
import { computed } from 'vue'
import { PLACEHOLDER_IMG } from '../../editor/defaults'

const props = withDefaults(
  defineProps<{
    src?: string
    poster?: string
    height?: number
    radius?: number
    marginX?: number
  }>(),
  { src: '', poster: '', height: 200, radius: 8, marginX: 16 },
)

const heightPx = computed(() => `${props.height}px`)
const radiusPx = computed(() => `${props.radius}px`)
const marginXPx = computed(() => `${props.marginX}px`)
</script>

<template>
  <div class="block-video">
    <video
      v-if="src"
      class="block-video__player"
      :src="src"
      :poster="poster || PLACEHOLDER_IMG"
      controls
    />
    <div v-else class="block-video__empty">在右侧属性面板设置视频地址</div>
  </div>
</template>

<style scoped lang="scss">
.block-video {
  padding: 0 v-bind(marginXPx);

  &__player,
  &__empty {
    height: v-bind(heightPx);
    border-radius: v-bind(radiusPx);
  }

  &__player {
    display: block;
    width: 100%;
    object-fit: cover;
    background: #000000;
  }

  &__empty {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    color: #9aa5b4;
    background: #e9edf3;
  }
}
</style>
