import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderPageHtml } from './static-renderer.js'
import {
  initDb,
  countPages,
  listPages,
  getPage,
  insertPage,
  updatePageSchema,
  updatePageBuild,
  deletePage,
} from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_FILE = path.join(__dirname, 'data', 'pages.json')
const BUILD_DIR = path.join(__dirname, 'builds')
const ASSETS_DIR = path.join(__dirname, 'built-assets')
const DIST_DIR = path.join(__dirname, '..', 'dist')
const PORT = Number(process.env.PORT || 3001)
const COMPONENT_TYPES = [
  'text',
  'image',
  'button',
  'divider',
  'carousel',
  'video',
  'countdown',
  'overlay',
  'product3d',
]

let seed = 0
function uid(prefix) {
  seed += 1
  return `${prefix}_${Date.now().toString(36)}_${seed}_${Math.random().toString(36).slice(2, 6)}`
}

function createDemoPage() {
  const now = Date.now()
  return {
    id: uid('p'),
    schema: {
      title: '双十二大促活动页',
      backgroundColor: '#ffffff',
      components: [
        {
          id: uid('c'),
          type: 'text',
          props: {
            content: '双十二狂欢购',
            fontSize: 28,
            color: '#333333',
            fontWeight: '700',
            textAlign: 'center',
            lineHeight: 1.6,
            padding: 20,
            backgroundColor: 'transparent',
          },
        },
        {
          id: uid('c'),
          type: 'text',
          props: {
            content: '全场低至 5 折,活动期间下单再享满减优惠',
            fontSize: 14,
            color: '#64748b',
            fontWeight: 'normal',
            textAlign: 'center',
            lineHeight: 1.6,
            padding: 12,
            backgroundColor: 'transparent',
          },
        },
        {
          id: uid('c'),
          type: 'countdown',
          props: {
            endTime: now + 3 * 24 * 3600 * 1000,
            label: '活动剩余时间',
            bgColor: '#1f2937',
            color: '#ffffff',
            fontSize: 16,
            marginX: 16,
            marginY: 12,
          },
        },
        {
          id: uid('c'),
          type: 'button',
          props: {
            text: '立即抢购',
            href: 'https://www.xueqiu.com',
            bgColor: '#ff5a3c',
            color: '#ffffff',
            height: 44,
            radius: 22,
            fontSize: 16,
            marginX: 16,
            marginY: 12,
          },
        },
      ],
    },
    createdAt: now,
    updatedAt: now,
    build: null,
  }
}

/** 首次启动且数据库为空时,优先导入旧的 pages.json,否则写入示例页 */
async function bootstrapData() {
  if ((await countPages()) > 0) return
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length > 0) {
      let imported = 0
      for (const item of parsed) {
        if (!item || typeof item.id !== 'string' || !safeId(item.id)) continue
        const now = Date.now()
        await insertPage({
          id: item.id,
          schema: normalizeSchema(item.schema),
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : now,
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now,
          build: item.build && typeof item.build === 'object' ? item.build : null,
        })
        imported += 1
      }
      fs.renameSync(DATA_FILE, `${DATA_FILE}.migrated`)
      console.log(`已从 pages.json 导入 ${imported} 条页面数据`)
      return
    }
  } catch {
    /* JSON 不存在或损坏,继续创建示例页 */
  }
  await insertPage(createDemoPage())
}

function normalizeSchema(input) {
  const data = input && typeof input === 'object' ? input : {}
  const rawComponents = Array.isArray(data.components) ? data.components : []
  const components = rawComponents
    .filter((c) => c && typeof c === 'object' && COMPONENT_TYPES.includes(c.type))
    .map((c) => ({
      id: typeof c.id === 'string' && c.id ? c.id : uid('c'),
      type: c.type,
      props: c.props && typeof c.props === 'object' && !Array.isArray(c.props) ? c.props : {},
    }))
  return {
    title: typeof data.title === 'string' && data.title ? data.title : '未命名活动页',
    backgroundColor: typeof data.backgroundColor === 'string' ? data.backgroundColor : '#ffffff',
    components,
  }
}

function summaryOf(page) {
  return {
    id: page.id,
    title: page.schema.title,
    componentCount: page.schema.components.length,
    createdAt: page.createdAt,
    updatedAt: page.updatedAt,
    build: page.build ?? null,
  }
}

function safeId(id) {
  return /^[a-zA-Z0-9_-]+$/.test(id)
}

const app = express()
app.use(express.json({ limit: '2mb' }))

app.get('/api/pages', async (_req, res) => {
  const pages = await listPages()
  res.json(pages.map(summaryOf))
})

app.post('/api/pages', async (req, res) => {
  const schema = normalizeSchema(req.body?.schema)
  const now = Date.now()
  const page = { id: uid('p'), schema, createdAt: now, updatedAt: now, build: null }
  await insertPage(page)
  res.status(201).json({ id: page.id, schema: page.schema })
})

app.get('/api/pages/:id', async (req, res) => {
  const page = await getPage(req.params.id)
  if (!page) return res.status(404).json({ error: '页面不存在' })
  res.json({
    id: page.id,
    schema: page.schema,
    createdAt: page.createdAt,
    updatedAt: page.updatedAt,
    build: page.build ?? null,
  })
})

app.put('/api/pages/:id', async (req, res) => {
  if (!req.body?.schema || !Array.isArray(req.body.schema.components)) {
    return res.status(400).json({ error: 'schema.components 必须是数组' })
  }
  const schema = normalizeSchema(req.body.schema)
  const updatedAt = Date.now()
  const ok = await updatePageSchema(req.params.id, schema, updatedAt)
  if (!ok) return res.status(404).json({ error: '页面不存在' })
  res.json({ id: req.params.id, updatedAt })
})

app.post('/api/pages/:id/build', async (req, res) => {
  const page = await getPage(req.params.id)
  if (!page) return res.status(404).json({ error: '页面不存在' })
  if (!safeId(page.id)) return res.status(400).json({ error: '非法页面 ID' })
  let html
  try {
    html = renderPageHtml(page.schema)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
  const outDir = path.join(BUILD_DIR, page.id)
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8')

  const build = {
    builtAt: Date.now(),
    url: `/built/${page.id}/index.html`,
    size: Buffer.byteLength(html, 'utf8'),
  }
  await updatePageBuild(page.id, build)
  res.json({ build })
})

app.delete('/api/pages/:id', async (req, res) => {
  const page = await getPage(req.params.id)
  if (!page) return res.status(404).json({ error: '页面不存在' })
  await deletePage(page.id)
  if (safeId(page.id)) {
    fs.rmSync(path.join(BUILD_DIR, page.id), { recursive: true, force: true })
  }
  res.json({ ok: true })
})

app.use('/built', express.static(BUILD_DIR))
app.use('/built-assets', express.static(ASSETS_DIR))
app.use(express.static(DIST_DIR))

app.use((_req, res) => {
  res.status(404).json({ error: '接口不存在' })
})

app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err)
  console.error('[server error]', err)
  res.status(500).json({ error: err?.message || '服务器内部错误' })
})

await initDb()
await bootstrapData()

app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`)
})
