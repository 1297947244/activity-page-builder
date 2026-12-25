export const COMPONENT_TYPES = [
  'text',
  'image',
  'button',
  'divider',
  'carousel',
  'video',
  'countdown',
  'overlay',
  'product3d',
] as const

export type ComponentType = (typeof COMPONENT_TYPES)[number]

/** 组件属性值的允许类型:文本、数值或字符串数组(如轮播图 URL 列表) */
export type PropValue = string | number | string[]

export interface PageNode {
  id: string
  type: ComponentType
  props: Record<string, PropValue>
}

export interface PageSchema {
  title: string
  backgroundColor: string
  components: PageNode[]
}
