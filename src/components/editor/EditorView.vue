<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useEditor } from '../../editor/store'
import type { PageSchema } from '../../types'
import MaterialPanel from './MaterialPanel.vue'
import CanvasPanel from './CanvasPanel.vue'
console.log(useEditor().state.schema)
import PropertyPanel from './PropertyPanel.vue'

const {
  state,
  canUndo,
  canRedo,
  select,
  undo,
  redo,
  removeComponent,
  updatePage,
  importSchema,
  loadSchema,
  toJSON,
} = useEditor()

const route = useRoute()
const router = useRouter()
const pageId = computed(() => (typeof route.query.page === 'string' ? route.query.page : ''))

const fileInput = ref<HTMLInputElement>()
const notice = ref('')
const saving = ref(false)
let noticeTimer: ReturnType<typeof setTimeout> | undefined

function toast(msg: string): void {
  notice.value = msg
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (notice.value = ''), 2200)
}

async function loadPage(id: string): Promise<void> {
  try {
    const res = await fetch(`/api/pages/${id}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as { schema: PageSchema }
    loadSchema(data.schema)
  } catch (err) {
    toast(`加载页面失败: ${(err as Error).message}`)
  }
}

async function save(): Promise<void> {
  if (!pageId.value) return
  saving.value = true
  try {
    const res = await fetch(`/api/pages/${pageId.value}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schema: state.schema }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    toast('已保存到服务端')
  } catch (err) {
    toast(`保存失败: ${(err as Error).message}`)
  } finally {
    saving.value = false
  }
}

function goPages(): void {
  router.push('/')
}

function preview(): void {
  sessionStorage.setItem('lowcode:draft', JSON.stringify(state.schema))
  window.open(`${import.meta.env.BASE_URL}#/preview?source=draft`, '_blank')
}

function publish(): void {
  const data = JSON.stringify(state.schema)
  localStorage.setItem('lowcode:published', data)
  console.log('[发布] 已保存发布数据:', JSON.parse(data))
  window.open(`${import.meta.env.BASE_URL}#/preview?source=published`, '_blank')
  toast('已发布,预览页使用发布版本渲染')
}

function exportJson(): void {
  const blob = new Blob([toJSON()], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${state.schema.title || 'activity-page'}.json`
  a.click()
  URL.revokeObjectURL(url)
}

async function onFileChange(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    const data = JSON.parse(await file.text())
    importSchema(data)
    toast('导入成功')
  } catch (err) {
    toast(`导入失败:${(err as Error).message}`)
  }
}

function onKeydown(e: KeyboardEvent): void {
  const target = e.target as HTMLElement | null
  const typing =
    !!target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable)
  if (typing) return
  const mod = e.metaKey || e.ctrlKey
  if (mod && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    if (e.shiftKey) redo()
    else undo()
  } else if (mod && e.key.toLowerCase() === 'y') {
    e.preventDefault()
    redo()
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedId) {
    e.preventDefault()
    removeComponent(state.selectedId)
  } else if (e.key === 'Escape') {
    select(null)
  }
}

watch(
  pageId,
  (id) => {
    if (id) void loadPage(id)
  },
  { immediate: true },
)

onMounted(() => {
  document.title = '活动页搭建器'
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(noticeTimer)
})
</script>

<template>
  <div class="editor">
    <header class="editor-header">
      <div class="brand">
        活动页搭建器<span class="brand-sub">Activity Page Builder</span>
      </div>
      <div class="page-title">
        <input
          :value="state.schema.title"
          placeholder="页面标题"
          @input="updatePage({ title: ($event.target as HTMLInputElement).value })"
        />
      </div>
      <div class="toolbar">
        <button class="btn" @click="goPages">页面列表</button>
        <span class="separator" />
        <button class="btn" :disabled="!canUndo" @click="undo">撤销</button>
        <button class="btn" :disabled="!canRedo" @click="redo">重做</button>
        <span class="separator" />
        <button class="btn" @click="exportJson">导出 JSON</button>
        <button class="btn" @click="fileInput?.click()">导入 JSON</button>
        <button v-if="pageId" class="btn" :disabled="saving" @click="save">
          {{ saving ? '保存中...' : '保存' }}
        </button>
        <button class="btn" @click="preview">预览</button>
        <button class="btn primary" @click="publish">发布</button>
        <input
          ref="fileInput"
          type="file"
          accept="application/json,.json"
          class="hidden-input"
          @change="onFileChange"
        />
      </div>
    </header>

    <main class="editor-main">
      <aside class="panel left-panel">
        <MaterialPanel />
      </aside>
      <section class="workspace">
        <CanvasPanel />
      </section>
      <aside class="panel right-panel">
        <PropertyPanel />
      </aside>
    </main>

    <transition name="fade">
      <div v-if="notice" class="toast">{{ notice }}</div>
    </transition>
  </div>
</template>
