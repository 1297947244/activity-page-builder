<script setup lang="ts">
import { useEditor } from '../../editor/store'
import { TYPE_LABELS } from '../../editor/defaults'

const { state, select, moveComponent, duplicateComponent, removeComponent } = useEditor()
</script>

<template>
  <div class="layer-panel">
    <p v-if="!state.schema.components.length" class="hint">
      还没有组件,从左侧拖入后在这里管理层级。
    </p>
    <div
      v-for="(node, index) in state.schema.components"
      :key="node.id"
      class="layer-item"
      :class="{ active: node.id === state.selectedId }"
      @click="select(node.id)"
    >
      <span class="layer-index">{{ index + 1 }}</span>
      <span class="layer-name">{{ TYPE_LABELS[node.type] }}</span>
      <div class="layer-actions">
        <button
          title="上移"
          :disabled="index === 0"
          @click.stop="moveComponent(node.id, -1)"
        >
          ↑
        </button>
        <button
          title="下移"
          :disabled="index === state.schema.components.length - 1"
          @click.stop="moveComponent(node.id, 1)"
        >
          ↓
        </button>
        <button title="复制" @click.stop="duplicateComponent(node.id)">复</button>
        <button title="删除" class="danger" @click.stop="removeComponent(node.id)">
          删
        </button>
      </div>
    </div>
  </div>
</template>
