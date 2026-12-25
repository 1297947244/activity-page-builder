import { createApp, h } from 'vue'
import './runtime.css'
import PageRenderer from '../components/render/PageRenderer.vue'
import type { PageSchema } from '../types'

function readSchema(): PageSchema {
  const el = document.getElementById('page-schema')
  if (el?.textContent) {
    try {
      const data = JSON.parse(el.textContent) as PageSchema
      if (data && Array.isArray(data.components)) return data
    } catch {
      /* 数据损坏时回退为空页面 */
    }
  }
  return { title: '活动页', backgroundColor: '#ffffff', components: [] }
}

const schema = readSchema()
document.title = schema.title || '活动页'

createApp({
  render: () => h(PageRenderer, { schema }),
}).mount('#app')
