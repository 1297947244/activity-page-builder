<script lang="ts">
export default {
  name: 'MaterialPanel',
}
</script>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import draggable from 'vuedraggable'
import { MATERIALS, createNode } from '../../editor/defaults'
import { useEditor } from '../../editor/store'
import type { Material } from '../../editor/defaults'
import type { ComponentType, PageNode } from '../../types'

const { addComponent } = useEditor()
const materials = reactive(MATERIALS.slice())
const dragging = ref(false)

function cloneMaterial(material: Material): PageNode {
  return createNode(material.type)
}

function onDragStart(): void {
  dragging.value = true
}

function onDragEnd(): void {
  setTimeout(() => (dragging.value = false), 150)
}

function add(type: ComponentType): void {
  if (dragging.value) return
  addComponent(type)
}
</script>

<template>
  <div class="material-panel">
    <h2 class="panel-title">组件</h2>
    <p class="panel-tip">拖拽组件到画布,或点击直接添加到页面底部</p>
    <draggable
      :list="materials"
      :group="{ name: 'widgets', pull: 'clone', put: false }"
      :clone="cloneMaterial"
      :force-fallback="true"
      :sort="false"
      item-key="type"
      class="material-grid"
      @start="onDragStart"
      @end="onDragEnd"
    >
      <template #item="{ element }">
        <div class="material-item" @click="add(element.type)">
          <div class="material-label">{{ element.label }}</div>
          <div class="material-desc">{{ element.desc }}</div>
        </div>
      </template>
    </draggable>
  </div>
</template>
