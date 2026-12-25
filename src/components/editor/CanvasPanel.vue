<script setup lang="ts">
import draggable from 'vuedraggable'
import { useEditor } from '../../editor/store'
import { TYPE_LABELS, overlayBoxStyle } from '../../editor/defaults'
import NodeRenderer from '../render/NodeRenderer.vue'
import type { ComponentType } from '../../types'

const editor = useEditor()
const { state } = editor

function labelOf(type: ComponentType): string {
  return TYPE_LABELS[type]
}

function onAdd(evt: { newIndex?: number }): void {
  const list = state.schema.components
  const node = evt.newIndex != null ? list[evt.newIndex] : list[list.length - 1]
  if (node) editor.select(node.id)
  editor.commit()
}

function onEnd(): void {
  editor.commit()
}
</script>

<template>
  <div class="canvas-wrap">
    <div class="phone">
      <div class="phone-status">{{ state.schema.title }}</div>
      <div class="phone-body" :style="{ backgroundColor: state.schema.backgroundColor }">
        <draggable
          v-model="state.schema.components"
          item-key="id"
          :group="{ name: 'widgets' }"
          :force-fallback="true"
          ghost-class="drag-ghost"
          class="canvas-list"
          @add="onAdd"
          @end="onEnd"
        >
          <template #item="{ element }">
            <div
              class="canvas-item"
              :class="{
                active: element.id === state.selectedId,
              }"
              :style="element.type === 'overlay' ? overlayBoxStyle(element.props) : undefined"
              @click.stop="editor.select(element.id)"
            >
              <span class="canvas-item-tag">{{ labelOf(element.type) }}</span>
              <NodeRenderer :node="element" />
            </div>
          </template>
        </draggable>
        <div v-if="!state.schema.components.length" class="canvas-empty">
          从左侧拖拽组件到这里开始搭建
        </div>
      </div>
    </div>
    <p class="canvas-hint">画布宽度 375px(iPhone 标准宽度)</p>
  </div>
</template>
