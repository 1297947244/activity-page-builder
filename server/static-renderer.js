import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 用页面模板 + 内嵌 Schema JSON 生成静态页面:
 * 服务端只负责把数据安全地注入模板,组件渲染完全复用前端的 Vue 组件
 * (打包产物见 src/renderer/runtime.ts -> server/built-assets,runtime 文件名带内容哈希)。
 */
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const TEMPLATE_FILE = path.join(__dirname, 'page-template.html')
const ASSETS_DIR = path.join(__dirname, 'built-assets')
const MANIFEST_FILE = path.join(ASSETS_DIR, '.vite', 'manifest.json')

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch])
}

/** 序列化后内嵌到 <script type="application/json">,转义 < 防止提前闭合标签 */
function serializeSchema(schema) {
  return JSON.stringify(schema ?? {})
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/** 从 Vite manifest 读取带哈希的渲染器资源路径 */
function loadRuntimeAssets() {
  let manifest
  try {
    manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'))
  } catch {
    throw new Error('渲染器资源缺失,请先执行 npm run build:renderer')
  }
  const entries = Object.values(manifest)
  const js = entries.find(
    (entry) => entry?.isEntry && typeof entry.file === 'string' && entry.file.endsWith('.js'),
  )
  const css = entries.find(
    (entry) => typeof entry?.file === 'string' && entry.file.endsWith('.css'),
  )
  if (!js || !css) {
    throw new Error('渲染器 manifest 不完整,请重新执行 npm run build:renderer')
  }
  return {
    js: `/built-assets/${js.file}`,
    css: `/built-assets/${css.file}`,
  }
}

export function renderPageHtml(schema) {
  const template = fs.readFileSync(TEMPLATE_FILE, 'utf8')
  const data = schema && typeof schema === 'object' ? schema : {}
  const title = escapeHtml(
    typeof data.title === 'string' && data.title ? data.title : '活动页',
  )
  const json = serializeSchema(data)
  const assets = loadRuntimeAssets()
  return template
    .replace('__PAGE_TITLE__', () => title)
    .replace('__RUNTIME_CSS__', () => escapeHtml(assets.css))
    .replace('__RUNTIME_JS__', () => escapeHtml(assets.js))
    .replace('__PAGE_SCHEMA__', () => json)
}
