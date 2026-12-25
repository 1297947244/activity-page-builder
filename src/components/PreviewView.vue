<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageRenderer from './render/PageRenderer.vue'
import { createEmptySchema } from '../editor/defaults'
import type { PageSchema } from '../types'

const route = useRoute()
const router = useRouter()

function tryParse(raw: string | null): PageSchema | null {
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as PageSchema
    if (data && Array.isArray(data.components)) return data
  } catch {
    /* ignore */
  }
  return null
}

function loadSchema(): PageSchema {
  const source = typeof route.query.source === 'string' ? route.query.source : ''
  const draft = () => tryParse(sessionStorage.getItem('lowcode:draft'))
  const published = () => tryParse(localStorage.getItem('lowcode:published'))
  if (source === 'published') return published() ?? draft() ?? createEmptySchema()
  return draft() ?? published() ?? createEmptySchema()
}

const schema = computed<PageSchema>(loadSchema)

watchEffect(() => {
  document.title = schema.value.title || '活动页预览'
})

function backToEditor(): void {
  router.push('/editor')
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape') backToEditor()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="preview-page" :style="{ backgroundColor: schema.backgroundColor }">
    <div class="preview-inner">
      <PageRenderer :schema="schema" />
    </div>
    <button class="back-btn" @click="backToEditor">返回编辑</button>
  </div>
</template>
