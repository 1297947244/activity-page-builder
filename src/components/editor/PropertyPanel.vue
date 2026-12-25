<script setup lang="ts">
import { ref } from 'vue'
import { useEditor } from '../../editor/store'
import { TYPE_LABELS } from '../../editor/defaults'
import type { PropValue } from '../../types'
import LayerPanel from './LayerPanel.vue'

const {
  state,
  selected,
  updateProps,
  updatePage,
  moveComponent,
  duplicateComponent,
  removeComponent,
} = useEditor()

const tab = ref<'props' | 'layers'>('props')
const node = selected

function patch(p: Record<string, PropValue>): void {
  if (node.value) updateProps(node.value.id, p)
}

function stringFrom(e: Event): string {
  return (e.target as HTMLInputElement | HTMLTextAreaElement).value
}

function numberFrom(e: Event): number {
  const v = Number((e.target as HTMLInputElement).value)
  return Number.isFinite(v) ? v : 0
}

function setCarouselImages(value: string): void {
  patch({
    images: value
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
  })
}

function imagesText(): string {
  const v = node.value?.props.images
  return Array.isArray(v) ? v.join('\n') : ''
}

function toLocalInput(ts: PropValue | undefined): string {
  const d = new Date(typeof ts === 'number' && ts ? ts : Date.now())
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fromLocalInput(value: string): void {
  const t = new Date(value).getTime()
  if (!Number.isNaN(t)) patch({ endTime: t })
}
</script>

<template>
  <div class="property-panel">
    <div class="panel-tabs">
      <button :class="{ active: tab === 'props' }" @click="tab = 'props'">属性</button>
      <button :class="{ active: tab === 'layers' }" @click="tab = 'layers'">图层</button>
    </div>

    <div v-if="tab === 'layers'" class="panel-body">
      <LayerPanel />
    </div>

    <div v-else class="panel-body">
      <div v-if="!node" class="panel-section">
        <h3 class="panel-title">页面设置</h3>
        <label class="field">
          页面标题
          <input
            class="input"
            :value="state.schema.title"
            @input="updatePage({ title: stringFrom($event) })"
          />
        </label>
        <label class="field">
          背景颜色
          <input
            type="color"
            :value="state.schema.backgroundColor"
            @input="updatePage({ backgroundColor: stringFrom($event) })"
          />
        </label>
        <p class="hint">选择画布中的组件后,可以在本面板编辑它的内容与样式。</p>
      </div>

      <template v-else>
        <div class="panel-section node-head">
          <span class="node-type">{{ TYPE_LABELS[node.type] }}</span>
          <span class="node-id">#{{ node.id.slice(-6) }}</span>
        </div>

        <!-- 文本 -->
        <div v-if="node.type === 'text'" class="panel-section">
          <label class="field">
            文本内容
            <textarea
              class="input"
              rows="4"
              :value="node.props.content"
              @input="patch({ content: stringFrom($event) })"
            />
          </label>
          <div class="field-row">
            <label class="field">
              字号
              <input
                class="input"
                type="number"
                :value="node.props.fontSize"
                @input="patch({ fontSize: numberFrom($event) })"
              />
            </label>
            <label class="field">
              行高
              <input
                class="input"
                type="number"
                step="0.1"
                :value="node.props.lineHeight"
                @input="patch({ lineHeight: numberFrom($event) })"
              />
            </label>
          </div>
          <label class="field">
            文字颜色
            <input
              type="color"
              :value="node.props.color"
              @input="patch({ color: stringFrom($event) })"
            />
          </label>
          <div class="field-row">
            <label class="field">
              字重
              <select
                class="input"
                :value="node.props.fontWeight"
                @change="patch({ fontWeight: stringFrom($event) })"
              >
                <option value="normal">常规</option>
                <option value="500">中等</option>
                <option value="600">加粗</option>
                <option value="700">特粗</option>
              </select>
            </label>
            <label class="field">
              对齐
              <select
                class="input"
                :value="node.props.textAlign"
                @change="patch({ textAlign: stringFrom($event) })"
              >
                <option value="left">左对齐</option>
                <option value="center">居中</option>
                <option value="right">右对齐</option>
              </select>
            </label>
          </div>
          <div class="field-row">
            <label class="field">
              内边距
              <input
                class="input"
                type="number"
                :value="node.props.padding"
                @input="patch({ padding: numberFrom($event) })"
              />
            </label>
            <label class="field">
              背景色
              <input
                type="color"
                :value="
                  node.props.backgroundColor === 'transparent'
                    ? '#ffffff'
                    : node.props.backgroundColor
                "
                @input="patch({ backgroundColor: stringFrom($event) })"
              />
            </label>
          </div>
        </div>

        <!-- 图片 -->
        <div v-else-if="node.type === 'image'" class="panel-section">
          <label class="field">
            图片地址
            <input
              class="input"
              :value="node.props.src"
              placeholder="https://..."
              @input="patch({ src: stringFrom($event) })"
            />
          </label>
          <label class="field">
            填充方式
            <select
              class="input"
              :value="node.props.fit"
              @change="patch({ fit: stringFrom($event) })"
            >
              <option value="cover">裁剪铺满</option>
              <option value="contain">完整显示</option>
              <option value="fill">拉伸填满</option>
            </select>
          </label>
          <div class="field-row">
            <label class="field">
              高度
              <input
                class="input"
                type="number"
                :value="node.props.height"
                @input="patch({ height: numberFrom($event) })"
              />
            </label>
            <label class="field">
              圆角
              <input
                class="input"
                type="number"
                :value="node.props.radius"
                @input="patch({ radius: numberFrom($event) })"
              />
            </label>
          </div>
          <label class="field">
            左右边距
            <input
              class="input"
              type="number"
              :value="node.props.marginX"
              @input="patch({ marginX: numberFrom($event) })"
            />
          </label>
        </div>

        <!-- 按钮 -->
        <div v-else-if="node.type === 'button'" class="panel-section">
          <label class="field">
            按钮文字
            <input
              class="input"
              :value="node.props.text"
              @input="patch({ text: stringFrom($event) })"
            />
          </label>
          <label class="field">
            跳转链接
            <input
              class="input"
              :value="node.props.href"
              placeholder="https://..."
              @input="patch({ href: stringFrom($event) })"
            />
          </label>
          <div class="field-row">
            <label class="field">
              背景色
              <input
                type="color"
                :value="node.props.bgColor"
                @input="patch({ bgColor: stringFrom($event) })"
              />
            </label>
            <label class="field">
              文字色
              <input
                type="color"
                :value="node.props.color"
                @input="patch({ color: stringFrom($event) })"
              />
            </label>
          </div>
          <div class="field-row">
            <label class="field">
              高度
              <input
                class="input"
                type="number"
                :value="node.props.height"
                @input="patch({ height: numberFrom($event) })"
              />
            </label>
            <label class="field">
              圆角
              <input
                class="input"
                type="number"
                :value="node.props.radius"
                @input="patch({ radius: numberFrom($event) })"
              />
            </label>
          </div>
          <label class="field">
            字号
            <input
              class="input"
              type="number"
              :value="node.props.fontSize"
              @input="patch({ fontSize: numberFrom($event) })"
            />
          </label>
        </div>

        <!-- 分割线 -->
        <div v-else-if="node.type === 'divider'" class="panel-section">
          <div class="field-row">
            <label class="field">
              颜色
              <input
                type="color"
                :value="node.props.color"
                @input="patch({ color: stringFrom($event) })"
              />
            </label>
            <label class="field">
              粗细
              <input
                class="input"
                type="number"
                :value="node.props.thickness"
                @input="patch({ thickness: numberFrom($event) })"
              />
            </label>
          </div>
          <label class="field">
            上下边距
            <input
              class="input"
              type="number"
              :value="node.props.marginY"
              @input="patch({ marginY: numberFrom($event) })"
            />
          </label>
        </div>

        <!-- 轮播图 -->
        <div v-else-if="node.type === 'carousel'" class="panel-section">
          <label class="field">
            图片列表(每行一个 URL,留空显示占位图)
            <textarea
              class="input"
              rows="4"
              :value="imagesText()"
              placeholder="https://example.com/1.jpg"
              @input="setCarouselImages(stringFrom($event))"
            />
          </label>
          <div class="field-row">
            <label class="field">
              高度
              <input
                class="input"
                type="number"
                :value="node.props.height"
                @input="patch({ height: numberFrom($event) })"
              />
            </label>
            <label class="field">
              间隔 (ms)
              <input
                class="input"
                type="number"
                :value="node.props.interval"
                @input="patch({ interval: numberFrom($event) })"
              />
            </label>
          </div>
          <div class="field-row">
            <label class="field">
              圆角
              <input
                class="input"
                type="number"
                :value="node.props.radius"
                @input="patch({ radius: numberFrom($event) })"
              />
            </label>
            <label class="field">
              左右边距
              <input
                class="input"
                type="number"
                :value="node.props.marginX"
                @input="patch({ marginX: numberFrom($event) })"
              />
            </label>
          </div>
        </div>

        <!-- 视频 -->
        <div v-else-if="node.type === 'video'" class="panel-section">
          <label class="field">
            视频地址
            <input
              class="input"
              :value="node.props.src"
              placeholder="https://.../video.mp4"
              @input="patch({ src: stringFrom($event) })"
            />
          </label>
          <label class="field">
            封面图地址
            <input
              class="input"
              :value="node.props.poster"
              placeholder="https://.../poster.jpg"
              @input="patch({ poster: stringFrom($event) })"
            />
          </label>
          <div class="field-row">
            <label class="field">
              高度
              <input
                class="input"
                type="number"
                :value="node.props.height"
                @input="patch({ height: numberFrom($event) })"
              />
            </label>
            <label class="field">
              左右边距
              <input
                class="input"
                type="number"
                :value="node.props.marginX"
                @input="patch({ marginX: numberFrom($event) })"
              />
            </label>
          </div>
        </div>

        <!-- 倒计时 -->
        <div v-else-if="node.type === 'countdown'" class="panel-section">
          <label class="field">
            标题
            <input
              class="input"
              :value="node.props.label"
              @input="patch({ label: stringFrom($event) })"
            />
          </label>
          <label class="field">
            结束时间
            <input
              class="input"
              type="datetime-local"
              :value="toLocalInput(node.props.endTime)"
              @input="fromLocalInput(stringFrom($event))"
            />
          </label>
          <div class="field-row">
            <label class="field">
              背景色
              <input
                type="color"
                :value="node.props.bgColor"
                @input="patch({ bgColor: stringFrom($event) })"
              />
            </label>
            <label class="field">
              文字色
              <input
                type="color"
                :value="node.props.color"
                @input="patch({ color: stringFrom($event) })"
              />
            </label>
          </div>
          <label class="field">
            字号
            <input
              class="input"
              type="number"
              :value="node.props.fontSize"
              @input="patch({ fontSize: numberFrom($event) })"
            />
          </label>
        </div>

        <!-- 浮层文字 -->
        <div v-else-if="node.type === 'overlay'" class="panel-section">
          <label class="field">
            文字内容
            <textarea
              class="input"
              rows="3"
              :value="node.props.text"
              @input="patch({ text: stringFrom($event) })"
            />
          </label>
          <label class="field">
            水平定位
            <select
              class="input"
              :value="node.props.alignX"
              @change="patch({ alignX: stringFrom($event) })"
            >
              <option value="left">靠左</option>
              <option value="center">居中(随分辨率自适应)</option>
              <option value="right">靠右</option>
            </select>
          </label>
          <div class="field-row">
            <label class="field">
              距顶 top
              <input
                class="input"
                type="number"
                :value="node.props.top"
                @input="patch({ top: numberFrom($event) })"
              />
            </label>
            <label class="field">
              水平偏移
              <input
                class="input"
                type="number"
                :value="node.props.left"
                @input="patch({ left: numberFrom($event) })"
              />
            </label>
          </div>
          <div class="field-row">
            <label class="field">
              宽度
              <input
                class="input"
                type="number"
                :value="node.props.width"
                @input="patch({ width: numberFrom($event) })"
              />
            </label>
            <label class="field">
              高度(0 自动)
              <input
                class="input"
                type="number"
                :value="node.props.height"
                @input="patch({ height: numberFrom($event) })"
              />
            </label>
          </div>
          <div class="field-row">
            <label class="field">
              层级 z-index
              <input
                class="input"
                type="number"
                :value="node.props.zIndex"
                @input="patch({ zIndex: numberFrom($event) })"
              />
            </label>
            <label class="field">
              字号
              <input
                class="input"
                type="number"
                :value="node.props.fontSize"
                @input="patch({ fontSize: numberFrom($event) })"
              />
            </label>
          </div>
          <div class="field-row">
            <label class="field">
              文字色
              <input
                type="color"
                :value="node.props.color"
                @input="patch({ color: stringFrom($event) })"
              />
            </label>
            <label class="field">
              背景色
              <input
                type="color"
                :value="node.props.bgColor"
                @input="patch({ bgColor: stringFrom($event) })"
              />
            </label>
          </div>
          <div class="field-row">
            <label class="field">
              背景不透明度
              <input
                class="input"
                type="number"
                step="0.1"
                min="0"
                max="1"
                :value="node.props.bgOpacity"
                @input="patch({ bgOpacity: numberFrom($event) })"
              />
            </label>
            <label class="field">
              对齐
              <select
                class="input"
                :value="node.props.textAlign"
                @change="patch({ textAlign: stringFrom($event) })"
              >
                <option value="left">左对齐</option>
                <option value="center">居中</option>
                <option value="right">右对齐</option>
              </select>
            </label>
          </div>
          <div class="field-row">
            <label class="field">
              内边距
              <input
                class="input"
                type="number"
                :value="node.props.padding"
                @input="patch({ padding: numberFrom($event) })"
              />
            </label>
            <label class="field">
              圆角
              <input
                class="input"
                type="number"
                :value="node.props.radius"
                @input="patch({ radius: numberFrom($event) })"
              />
            </label>
          </div>
        </div>

        <!-- 3D 商品 -->
        <div v-else-if="node.type === 'product3d'" class="panel-section">
          <label class="field">
            内置模型
            <select
              class="input"
              :value="node.props.preset"
              :disabled="!!node.props.src"
              @change="patch({ preset: stringFrom($event) })"
            >
              <option value="speaker">智能音箱</option>
              <option value="bottle">香氛瓶</option>
            </select>
          </label>
          <label class="field">
            模型地址(glTF / GLB,留空用内置模型)
            <input
              class="input"
              :value="node.props.src"
              placeholder="https://.../model.glb"
              @input="patch({ src: stringFrom($event) })"
            />
          </label>
          <div class="field-row">
            <label class="field">
              主体颜色
              <input
                type="color"
                :value="node.props.color"
                @input="patch({ color: stringFrom($event) })"
              />
            </label>
            <label class="field">
              背景色
              <input
                type="color"
                :value="
                  node.props.bgColor === 'transparent' ? '#ffffff' : node.props.bgColor
                "
                @input="patch({ bgColor: stringFrom($event) })"
              />
            </label>
          </div>
          <div class="field-row">
            <label class="field">
              高度
              <input
                class="input"
                type="number"
                :value="node.props.height"
                @input="patch({ height: numberFrom($event) })"
              />
            </label>
            <label class="field">
              圆角
              <input
                class="input"
                type="number"
                :value="node.props.radius"
                @input="patch({ radius: numberFrom($event) })"
              />
            </label>
          </div>
          <div class="field-row">
            <label class="field">
              自动旋转
              <select
                class="input"
                :value="String(node.props.autoRotate)"
                @change="patch({ autoRotate: Number(stringFrom($event)) })"
              >
                <option value="1">开启</option>
                <option value="0">关闭</option>
              </select>
            </label>
            <label class="field">
              旋转速度
              <input
                class="input"
                type="number"
                step="0.1"
                :value="node.props.autoRotateSpeed"
                @input="patch({ autoRotateSpeed: numberFrom($event) })"
              />
            </label>
          </div>
          <label class="field">
            左右边距
            <input
              class="input"
              type="number"
              :value="node.props.marginX"
              @input="patch({ marginX: numberFrom($event) })"
            />
          </label>
        </div>

        <div class="panel-section node-actions">
          <button class="btn" @click="moveComponent(node.id, -1)">上移</button>
          <button class="btn" @click="moveComponent(node.id, 1)">下移</button>
          <button class="btn" @click="duplicateComponent(node.id)">复制</button>
          <button class="btn danger" @click="removeComponent(node.id)">删除</button>
        </div>
      </template>
    </div>
  </div>
</template>
