/**
 * 3D 商品展示场景管理器（按需加载，勿在模块顶部被静态引用之外使用）。
 *
 * 设计要点：
 * - 渲染器 / 相机 / IBL 环境光 / 轨道控制器一次性创建；
 * - 模型支持「内置程序化模型」(speaker / bottle) 与「远程 glTF/GLB URL」两种来源；
 * - IntersectionObserver 离屏暂停渲染，ResizeObserver 自适应容器尺寸；
 * - 组件卸载时遍历释放 geometry / material / texture，避免 WebGL 内存泄漏。
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export type ProductPreset = 'speaker' | 'bottle'

export interface Product3DOptions {
  preset: ProductPreset
  color: string
  /** 远程 glTF / GLB 地址，留空使用内置模型 */
  src: string
  autoRotate: boolean
  autoRotateSpeed: number
}

export interface Product3DHandle {
  update: (next: Partial<Product3DOptions>) => void
  dispose: () => void
}

/** 模型统一归一化到该高度（世界坐标单位），保证不同模型取景一致 */
const MODEL_HEIGHT = 1.9
const GROUND_Y = -1.0
/** 阴影贴片所在高度，略低于地面避免 z-fighting */
const SHADOW_Y = GROUND_Y - 0.04

export function mountProduct3D(
  container: HTMLElement,
  initial: Product3DOptions,
): Product3DHandle {
  if (typeof window === 'undefined' || !('WebGLRenderingContext' in window)) {
    throw new Error('当前环境不支持 WebGL')
  }

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
  camera.position.set(0, 0.55, 4.05)

  // 基于 RoomEnvironment 的 IBL，让 PBR 材质有真实的高光与反射
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new RoomEnvironment()
  const envTexture = pmrem.fromScene(envScene, 0.04).texture
  scene.environment = envTexture
  scene.environmentIntensity = 1.05

  // 主光 + 补光，强化产品轮廓
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.5)
  keyLight.position.set(2.4, 4, 3)
  scene.add(keyLight)
  const fillLight = new THREE.DirectionalLight(0xdfe8ff, 0.55)
  fillLight.position.set(-3, 1.5, -2)
  scene.add(fillLight)

  // 低成本接触阴影：一张径向渐变贴图平铺在地面
  const shadowTexture = createRadialShadowTexture()
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.7),
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.4,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = SHADOW_Y
  scene.add(shadow)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(0, -0.05, 0)
  controls.enablePan = false
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.minDistance = 2.8
  controls.maxDistance = 5.4
  controls.minPolarAngle = Math.PI * 0.3
  controls.maxPolarAngle = Math.PI * 0.62
  controls.autoRotate = initial.autoRotate
  controls.autoRotateSpeed = initial.autoRotateSpeed

  const holder = new THREE.Group()
  scene.add(holder)

  let current: Product3DOptions = { ...initial }
  let modelRoot: THREE.Object3D | null = null
  let disposed = false
  let visible = true

  function clearModel(): void {
    if (!modelRoot) return
    holder.remove(modelRoot)
    disposeObject(modelRoot)
    modelRoot = null
  }

  function setModel(root: THREE.Object3D): void {
    normalizeModel(root)
    clearModel()
    modelRoot = root
    holder.add(root)
  }

  function buildModel(opts: Product3DOptions): void {
    if (opts.src) {
      loadGltf(opts.src, opts)
      return
    }
    setModel(opts.preset === 'bottle' ? buildBottle(opts.color) : buildSpeaker(opts.color))
  }

  function loadGltf(src: string, opts: Product3DOptions): void {
    clearModel()
    new GLTFLoader().load(
      src,
      (gltf) => {
        if (disposed) {
          disposeObject(gltf.scene)
          return
        }
        setModel(gltf.scene)
      },
      undefined,
      () => {
        // 远程模型失败时回退内置模型，保证页面不出现空白
        if (!disposed && !modelRoot) {
          setModel(opts.preset === 'bottle' ? buildBottle(opts.color) : buildSpeaker(opts.color))
        }
      },
    )
  }

  function resize(): void {
    const width = Math.max(container.clientWidth, 1)
    const height = Math.max(container.clientHeight, 1)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)
  resize()

  const intersectionObserver = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true
  })
  intersectionObserver.observe(container)

  const clock = new THREE.Clock()
  renderer.setAnimationLoop(() => {
    if (disposed) return
    const delta = Math.min(clock.getDelta(), 0.05)
    if (!visible) return
    controls.update(delta)
    renderer.render(scene, camera)
  })

  buildModel(current)

  return {
    update(next) {
      const prev = current
      current = { ...current, ...next }
      if (next.preset !== undefined || next.color !== undefined || next.src !== undefined) {
        if (
          prev.preset !== current.preset ||
          prev.color !== current.color ||
          prev.src !== current.src
        ) {
          buildModel(current)
        }
      }
      controls.autoRotate = current.autoRotate
      controls.autoRotateSpeed = current.autoRotateSpeed
    },
    dispose() {
      disposed = true
      renderer.setAnimationLoop(null)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      controls.dispose()
      clearModel()
      disposeObject(shadow)
      shadowTexture.dispose()
      envTexture.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

/* ------------------------------------------------------------------ */
/* 内置程序化模型                                                       */
/* ------------------------------------------------------------------ */

function buildSpeaker(color: string): THREE.Group {
  const group = new THREE.Group()

  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.32,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
  })
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.36, 1.32, 0.9, 5, 0.18), bodyMaterial)
  group.add(body)

  // 正面织物网罩
  const grille = new THREE.Mesh(
    new RoundedBoxGeometry(1.14, 1.0, 0.04, 4, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.95, metalness: 0 }),
  )
  grille.position.set(0, 0.02, 0.45)
  group.add(grille)

  // 顶部按键与 LED 环
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 1, roughness: 0.3 })
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 40), metal)
  button.position.y = 0.67
  group.add(button)

  const led = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.012, 12, 48),
    new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x3b82f6,
      emissiveIntensity: 1.8,
      roughness: 0.4,
    }),
  )
  led.rotation.x = Math.PI / 2
  led.position.y = 0.685
  group.add(led)

  // 底座
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.54, 0.05, 48), metal)
  base.position.y = -0.68
  group.add(base)

  return group
}

function buildBottle(color: string): THREE.Group {
  const group = new THREE.Group()

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xf2f5f9,
    transmission: 1,
    thickness: 0.55,
    roughness: 0.06,
    ior: 1.45,
    metalness: 0,
    transparent: true,
  })
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.25, 64), glass)
  body.position.y = -0.15
  group.add(body)

  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.33, 0.72, 64),
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(color),
      roughness: 0.2,
      metalness: 0,
    }),
  )
  liquid.position.y = -0.26
  group.add(liquid)

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.1, 48), glass)
  neck.position.y = 0.53
  group.add(neck)

  const gold = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 1, roughness: 0.24 })
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 12, 48), gold)
  collar.rotation.x = Math.PI / 2
  collar.position.y = 0.58
  group.add(collar)

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.32, 48), gold)
  cap.position.y = 0.76
  group.add(cap)

  return group
}

/* ------------------------------------------------------------------ */
/* 工具函数                                                             */
/* ------------------------------------------------------------------ */

/** 把任意模型缩放并摆放到统一取景框：最大边 = MODEL_HEIGHT，底部贴地 */
function normalizeModel(root: THREE.Object3D): void {
  const box = new THREE.Box3().setFromObject(root)
  const size = box.getSize(new THREE.Vector3())
  const maxDim = Math.max(size.x, size.y, size.z) || 1
  root.scale.setScalar(MODEL_HEIGHT / maxDim)

  box.setFromObject(root)
  const center = box.getCenter(new THREE.Vector3())
  root.position.x -= center.x
  root.position.z -= center.z
  root.position.y += GROUND_Y - box.min.y
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
    gradient.addColorStop(0, 'rgba(15, 23, 42, 0.55)')
    gradient.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)')
    gradient.addColorStop(1, 'rgba(15, 23, 42, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 128, 128)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function disposeObject(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    if (!mesh.material) return
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of materials) disposeMaterial(material)
  })
}

function disposeMaterial(material: THREE.Material): void {
  for (const value of Object.values(material as unknown as Record<string, unknown>)) {
    if (value instanceof THREE.Texture) value.dispose()
  }
  material.dispose()
}
