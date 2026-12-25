<script setup lang="ts">
import type { PageSchema } from '../../types'
import { overlayBoxStyle } from '../../editor/defaults'
import NodeRenderer from './NodeRenderer.vue'

defineProps<{ schema: PageSchema }>()
</script>

<template>
  <div class="page-renderer" :style="{ backgroundColor: schema.backgroundColor }">
    <template v-for="node in schema.components" :key="node.id">
      <div
        v-if="node.type === 'overlay'"
        class="overlay-layer"
        :style="overlayBoxStyle(node.props)"
      >
        <NodeRenderer :node="node" />
      </div>
      <NodeRenderer v-else :node="node" />
    </template>
    <div v-if="!schema.components.length" class="page-empty">页面暂无组件</div>
  </div>
</template>

<style scoped>
.page-renderer {
  position: relative;
}
</style>
