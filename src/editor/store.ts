import { computed, reactive } from 'vue'
import {
  COMPONENT_TYPES,
  type ComponentType,
  type PageNode,
  type PageSchema,
  type PropValue,
} from '../types'
import { MATERIALS, createEmptySchema, createNode, uid } from './defaults'

const STORAGE_KEY = 'lowcode:page-schema'

function demoSchema(): PageSchema {
  const schema = createEmptySchema()
  schema.title = '双十二大促活动页'

  const carousel = createNode('carousel')
  const title = createNode('text')
  Object.assign(title.props, {
    content: '双十二狂欢购',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    padding: 20,
  })
  const desc = createNode('text')
  Object.assign(desc.props, {
    content: '全场低至 5 折,活动期间下单再享满减优惠',
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    padding: 12,
  })
  const countdown = createNode('countdown')
  const divider = createNode('divider')
  const button = createNode('button')
  Object.assign(button.props, { text: '立即抢购', href: 'https://www.xueqiu.com' })

  schema.components = [carousel, title, desc, countdown, divider, button]
  return schema
}

function loadInitialSchema(): PageSchema {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as PageSchema
      if (parsed && Array.isArray(parsed.components)) return parsed
    }
  } catch {
    /* ignore broken storage */
  }
  return demoSchema()
}

interface EditorState {
  schema: PageSchema
  selectedId: string | null
  undoStack: string[]
  redoStack: string[]
  lastCommitted: string
}

const state = reactive<EditorState>({
  schema: loadInitialSchema(),
  selectedId: null,
  undoStack: [],
  redoStack: [],
  lastCommitted: '',
})
state.lastCommitted = JSON.stringify(state.schema)

let commitTimer: ReturnType<typeof setTimeout> | undefined
let persistTimer: ReturnType<typeof setTimeout> | undefined

function serialize(): string {
  return JSON.stringify(state.schema)
}

function persist(): void {
  clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, serialize())
    } catch {
      /* storage full or disabled */
    }
  }, 500)
}

/** 立即把当前状态快照压入撤销栈(去重) */
function commitNow(): void {
  clearTimeout(commitTimer)
  commitTimer = undefined
  const current = serialize()
  if (current === state.lastCommitted) return
  state.undoStack.push(state.lastCommitted)
  if (state.undoStack.length > 80) state.undoStack.shift()
  state.redoStack.length = 0
  state.lastCommitted = current
  persist()
}

/** 合并连续输入(如打字、拖滑块)为一次历史记录 */
function scheduleCommit(): void {
  clearTimeout(commitTimer)
  commitTimer = setTimeout(commitNow, 400)
}

const selected = computed(
  () => state.schema.components.find((c) => c.id === state.selectedId) ?? null,
)
const canUndo = computed(
  () =>
    state.undoStack.length > 0 ||
    JSON.stringify(state.schema) !== state.lastCommitted,
)
const canRedo = computed(() => state.redoStack.length > 0)

function select(id: string | null): void {
  state.selectedId = id
}

function addComponent(type: ComponentType): string {
  const node = createNode(type)
  state.schema.components.push(node)
  state.selectedId = node.id
  commitNow()
  return node.id
}

function removeComponent(id: string): void {
  const list = state.schema.components
  const idx = list.findIndex((c) => c.id === id)
  if (idx < 0) return
  list.splice(idx, 1)
  if (state.selectedId === id) {
    state.selectedId = list[Math.min(idx, list.length - 1)]?.id ?? null
  }
  commitNow()
}

function duplicateComponent(id: string): void {
  const list = state.schema.components
  const idx = list.findIndex((c) => c.id === id)
  if (idx < 0) return
  const copy = JSON.parse(JSON.stringify(list[idx])) as PageNode
  copy.id = uid()
  list.splice(idx + 1, 0, copy)
  state.selectedId = copy.id
  commitNow()
}

function moveComponent(id: string, delta: number): void {
  const list = state.schema.components
  const idx = list.findIndex((c) => c.id === id)
  const target = idx + delta
  if (idx < 0 || target < 0 || target >= list.length) return
  const [node] = list.splice(idx, 1)
  list.splice(target, 0, node)
  commitNow()
}

function updateProps(id: string, patch: Record<string, PropValue>): void {
  const node = state.schema.components.find((c) => c.id === id)
  if (!node) return
  Object.assign(node.props, patch)
  scheduleCommit()
}

function updatePage(
  patch: Partial<Pick<PageSchema, 'title' | 'backgroundColor'>>,
): void {
  Object.assign(state.schema, patch)
  scheduleCommit()
}

function restore(json: string): void {
  state.schema = JSON.parse(json) as PageSchema
  state.lastCommitted = json
  if (!state.schema.components.some((c) => c.id === state.selectedId)) {
    state.selectedId = null
  }
  persist()
}

function undo(): void {
  commitNow()
  if (!state.undoStack.length) return
  const prev = state.undoStack.pop() as string
  state.redoStack.push(serialize())
  restore(prev)
}

function redo(): void {
  commitNow()
  if (!state.redoStack.length) return
  const next = state.redoStack.pop() as string
  state.undoStack.push(serialize())
  restore(next)
}

function importSchema(input: unknown): void {
  const data = input as PageSchema
  if (!data || !Array.isArray(data.components)) {
    throw new Error('JSON 缺少 components 数组')
  }
  const components: PageNode[] = data.components
    .filter((c) => c && COMPONENT_TYPES.includes(c.type))
    .map((c) => {
      const base = createNode(c.type)
      return { ...base, props: { ...base.props, ...(c.props ?? {}) } }
    })
  state.schema = {
    title: typeof data.title === 'string' ? data.title : '未命名活动页',
    backgroundColor:
      typeof data.backgroundColor === 'string' ? data.backgroundColor : '#ffffff',
    components,
  }
  state.selectedId = null
  state.undoStack.length = 0
  state.redoStack.length = 0
  state.lastCommitted = serialize()
  persist()
}

/** 加载服务端保存的 Schema(保留节点 id,清空撤销历史) */
function loadSchema(input: PageSchema): void {
  if (!input || !Array.isArray(input.components)) {
    throw new Error('页面数据缺少 components 数组')
  }
  state.schema = {
    title: typeof input.title === 'string' ? input.title : '未命名活动页',
    backgroundColor:
      typeof input.backgroundColor === 'string' ? input.backgroundColor : '#ffffff',
    components: input.components,
  }
  state.selectedId = null
  state.undoStack.length = 0
  state.redoStack.length = 0
  state.lastCommitted = serialize()
  persist()
}

function toJSON(): string {
  return JSON.stringify(state.schema, null, 2)
}

export function useEditor() {
  return {
    state,
    materials: MATERIALS,
    selected,
    canUndo,
    canRedo,
    select,
    addComponent,
    removeComponent,
    duplicateComponent,
    moveComponent,
    updateProps,
    updatePage,
    undo,
    redo,
    commit: commitNow,
    importSchema,
    loadSchema,
    toJSON,
  }
}
