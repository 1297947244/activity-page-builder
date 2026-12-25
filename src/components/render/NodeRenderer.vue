<script setup lang="ts">
import type { PageNode } from '../../types'
import TextBlock from './TextBlock.vue'
import ImageBlock from './ImageBlock.vue'
import ButtonBlock from './ButtonBlock.vue'
import DividerBlock from './DividerBlock.vue'
import CarouselBlock from './CarouselBlock.vue'
import VideoBlock from './VideoBlock.vue'
import CountdownBlock from './CountdownBlock.vue'
import OverlayBlock from './OverlayBlock.vue'
import Product3DBlock from './Product3DBlock.vue'

defineProps<{ node: PageNode }>()
</script>

<template>
  <TextBlock v-if="node.type === 'text'" v-bind="node.props" />
  <ImageBlock v-else-if="node.type === 'image'" v-bind="node.props" />
  <ButtonBlock v-else-if="node.type === 'button'" v-bind="node.props" />
  <DividerBlock v-else-if="node.type === 'divider'" v-bind="node.props" />
  <CarouselBlock v-else-if="node.type === 'carousel'" v-bind="node.props" />
  <VideoBlock v-else-if="node.type === 'video'" v-bind="node.props" />
  <CountdownBlock v-else-if="node.type === 'countdown'" v-bind="node.props" />
  <OverlayBlock v-else-if="node.type === 'overlay'" v-bind="node.props" />
  <Product3DBlock v-else-if="node.type === 'product3d'" v-bind="node.props" />
</template>
