import type { ComponentType, PageNode, PageSchema, PropValue } from '../types'

export const PLACEHOLDER_IMG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="750" height="400"><rect width="100%" height="100%" fill="#e9edf3"/><text x="50%" y="50%" font-family="PingFang SC, sans-serif" font-size="24" fill="#9aa5b4" text-anchor="middle" dominant-baseline="middle">点击设置图片</text></svg>',
)}`

let seed = 0

export function uid(): string {
  seed += 1
  return `c_${Date.now().toString(36)}_${seed}`
}

export interface Material {
  type: ComponentType
  label: string
  desc: string
}

export const MATERIALS: Material[] = [
  { type: 'text', label: '文本', desc: '标题 / 段落 / 说明' },
  { type: 'image', label: '图片', desc: '单张图片' },
  { type: 'button', label: '按钮', desc: '带跳转链接' },
  { type: 'divider', label: '分割线', desc: '内容分隔' },
  { type: 'carousel', label: '轮播图', desc: '自动轮播图片' },
  { type: 'video', label: '视频', desc: '视频播放器' },
  { type: 'countdown', label: '倒计时', desc: '活动剩余时间' },
  { type: 'overlay', label: '浮层文字', desc: '绝对定位覆盖在页面上' },
  { type: 'product3d', label: '3D 商品', desc: 'Three.js 模型旋转展示' },
]

export const DEFAULT_PROPS: Record<ComponentType, Record<string, PropValue>> = {
  text: {
    content: '这里是文本内容,可以在右侧属性面板中编辑',
    fontSize: 16,
    color: '#333333',
    fontWeight: 'normal',
    textAlign: 'left',
    lineHeight: 1.6,
    padding: 16,
    backgroundColor: 'transparent',
  },
  image: { src: PLACEHOLDER_IMG, fit: 'cover', height: 200, radius: 8, marginX: 16 },
  button: {
    text: '立即参与',
    href: '',
    bgColor: '#ff5a3c',
    color: '#ffffff',
    height: 44,
    radius: 22,
    fontSize: 16,
    marginX: 16,
    marginY: 12,
  },
  divider: { color: '#e5e7eb', thickness: 1, marginX: 16, marginY: 16 },
  carousel: { images: [], height: 200, interval: 3000, radius: 8, marginX: 16 },
  video: { src: '', poster: '', height: 200, radius: 8, marginX: 16 },
  countdown: {
    endTime: Date.now() + 2 * 24 * 3600 * 1000,
    label: '活动剩余时间',
    bgColor: '#1f2937',
    color: '#ffffff',
    fontSize: 16,
    marginX: 16,
    marginY: 12,
  },
  overlay: {
    text: '浮层文字说明',
    top: 120,
    left: 0,
    alignX: 'center',
    width: 200,
    height: 0,
    zIndex: 5,
    fontSize: 16,
    color: '#ffffff',
    bgColor: '#0f172a',
    bgOpacity: 0.6,
    padding: 8,
    radius: 6,
    textAlign: 'left',
  },
  product3d: {
    preset: 'speaker',
    color: '#3b82f6',
    src: '',
    height: 260,
    radius: 12,
    marginX: 16,
    autoRotate: 1,
    autoRotateSpeed: 1.2,
    bgColor: '#f5f7fa',
  },
}

/** 浮层几何定位:由 PageRenderer / CanvasPanel 统一施加,保证三端一致 */
export function overlayBoxStyle(props: Record<string, PropValue>): Record<string, string> {
  const num = (v: PropValue | undefined, fallback: number) =>
    typeof v === 'number' ? v : fallback
  const alignX = props.alignX === 'center' || props.alignX === 'right' ? props.alignX : 'left'
  const offsetX = num(props.left, 16)
  const width = num(props.width, 200)

  const style: Record<string, string> = {
    position: 'absolute',
    top: `${num(props.top, 120)}px`,
    width: `${width}px`,
    zIndex: String(num(props.zIndex, 5)),
  }

  // 水平定位:居中/右对齐用容器百分比计算,随分辨率自适应;
  // 居中用「已知宽度精确算左边界」,不依赖 transform,避免与 Sortable 拖拽冲突。
  if (alignX === 'left') {
    style.left = `${offsetX}px`
  } else if (alignX === 'right') {
    style.right = `${offsetX}px`
  } else {
    style.left = `calc(50% - ${width / 2}px + ${offsetX}px)`
  }
  return style
}

export function createNode(type: ComponentType): PageNode {
  return { id: uid(), type, props: JSON.parse(JSON.stringify(DEFAULT_PROPS[type])) }
}

export function createEmptySchema(): PageSchema {
  return { title: '未命名活动页', backgroundColor: '#ffffff', components: [] }
}

export const TYPE_LABELS: Record<ComponentType, string> = {
  text: '文本',
  image: '图片',
  button: '按钮',
  divider: '分割线',
  carousel: '轮播图',
  video: '视频',
  countdown: '倒计时',
  overlay: '浮层文字',
  product3d: '3D 商品',
}
