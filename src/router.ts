import { createRouter, createWebHashHistory } from 'vue-router'
import EditorView from './components/editor/EditorView.vue'
import PreviewView from './components/PreviewView.vue'
import PageListView from './components/PageListView.vue'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'pages', component: PageListView },
    { path: '/editor', name: 'editor', component: EditorView },
    { path: '/preview', name: 'preview', component: PreviewView },
    { path: '/pages', redirect: '/' },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
