<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

interface BuildInfo {
  builtAt: number
  url: string
  size?: number
}

interface PageSummary {
  id: string
  title: string
  componentCount: number
  createdAt: number
  updatedAt: number
  build: BuildInfo | null
}

const router = useRouter()
const pages = ref<PageSummary[]>([])
const loading = ref(true)
const error = ref('')
const notice = ref('')
const busyId = ref('')
const creating = ref(false)
let noticeTimer: ReturnType<typeof setTimeout> | undefined

function toast(msg: string): void {
  notice.value = msg
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (notice.value = ''), 2200)
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    /* 非 JSON 响应 */
  }
  if (!res.ok) {
    const msg =
      data && typeof data === 'object' && 'error' in data
        ? String((data as { error: unknown }).error)
        : `请求失败 (HTTP ${res.status})`
    throw new Error(msg)
  }
  return data as T
}

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    pages.value = await api<PageSummary[]>('/api/pages')
  } catch (err) {
    error.value = (err as Error).message
  } finally {
    loading.value = false
  }
}

async function createPage(): Promise<void> {
  creating.value = true
  try {
    const created = await api<{ id: string }>('/api/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    router.push({ path: '/editor', query: { page: created.id } })
  } catch (err) {
    toast(`新建失败: ${(err as Error).message}`)
  } finally {
    creating.value = false
  }
}

function editPage(id: string): void {
  router.push({ path: '/editor', query: { page: id } })
}

async function buildPage(item: PageSummary): Promise<void> {
  busyId.value = item.id
  try {
    const res = await api<{ build: BuildInfo }>(`/api/pages/${item.id}/build`, { method: 'POST' })
    item.build = res.build
    toast(`「${item.title}」构建成功`)
  } catch (err) {
    toast(`构建失败: ${(err as Error).message}`)
  } finally {
    busyId.value = ''
  }
}

async function removePage(item: PageSummary): Promise<void> {
  if (!window.confirm(`确定删除「${item.title}」吗?`)) return
  try {
    await api(`/api/pages/${item.id}`, { method: 'DELETE' })
    pages.value = pages.value.filter((p) => p.id !== item.id)
    toast('已删除')
  } catch (err) {
    toast(`删除失败: ${(err as Error).message}`)
  }
}

function formatTime(ts: number): string {
  if (!ts) return '-'
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

function isStale(item: PageSummary): boolean {
  return !!item.build && item.build.builtAt < item.updatedAt
}

onMounted(load)
</script>

<template>
  <div class="pages-view">
    <header class="editor-header">
      <div class="brand">
        活动页搭建器<span class="brand-sub">Page List</span>
      </div>
      <div class="toolbar">
        <button class="btn" @click="router.push('/editor')">打开搭建器</button>
        <button class="btn primary" :disabled="creating" @click="createPage">新建页面</button>
      </div>
    </header>

    <main class="pages-main">
      <div v-if="loading" class="pages-state">加载中...</div>
      <div v-else-if="error" class="pages-state error">
        {{ error }}
        <button class="btn" @click="load">重试</button>
      </div>
      <div v-else-if="!pages.length" class="pages-state">
        还没有页面,点击右上角"新建页面"开始。
      </div>
      <ul v-else class="page-list">
        <li v-for="item in pages" :key="item.id" class="page-item">
          <div class="page-info">
            <div class="page-name">{{ item.title }}</div>
            <div class="page-meta">
              <span>{{ item.componentCount }} 个组件</span>
              <span>更新于 {{ formatTime(item.updatedAt) }}</span>
              <span v-if="!item.build" class="badge">未构建</span>
              <span v-else-if="isStale(item)" class="badge warn">需重新构建</span>
              <span v-else class="badge ok">已构建 {{ formatTime(item.build.builtAt) }}</span>
            </div>
          </div>
          <div class="page-actions">
            <button class="btn" @click="editPage(item.id)">编辑</button>
            <button class="btn primary" :disabled="busyId === item.id" @click="buildPage(item)">
              {{ busyId === item.id ? '构建中...' : item.build ? '重新构建' : '构建' }}
            </button>
            <a
              v-if="item.build"
              class="btn"
              :href="item.build.url"
              target="_blank"
              rel="noopener"
            >打开静态页</a>
            <button class="btn danger" @click="removePage(item)">删除</button>
          </div>
        </li>
      </ul>
    </main>

    <transition name="fade">
      <div v-if="notice" class="toast">{{ notice }}</div>
    </transition>
  </div>
</template>

<style scoped lang="scss">
.pages-view {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

.pages-main {
  flex: 1;
  width: 100%;
  max-width: 920px;
  margin: 0 auto;
  padding: 28px 20px 60px;
}

.pages-state {
  padding: 80px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  color: #64748b;
  text-align: center;

  &.error {
    color: #dc2626;
  }
}

.page-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.page-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 18px;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.page-info {
  min-width: 0;
}

.page-name {
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.page-meta {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: #64748b;
}

.badge {
  padding: 1px 8px;
  border-radius: 999px;
  background: #eef2f7;
  color: #64748b;

  &.ok {
    background: #dcfce7;
    color: #15803d;
  }

  &.warn {
    background: #fef3c7;
    color: #b45309;
  }
}

.page-actions {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;

  .btn {
    display: inline-block;
    text-decoration: none;
  }
}
</style>
