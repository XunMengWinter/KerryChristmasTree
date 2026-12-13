import { buildCrowd } from './crowd'
import { controls } from './controls'
import * as T from 'three'
import { Batch, uniforms } from './model'
import { buildTree } from './tree'
import { buildPlaza } from './plaza'
import { makePipeline } from './render'

const canvas = document.querySelector('canvas')
const scene = new T.Scene()
const tree = new T.Group()
scene.add(tree)
const camera = new T.PerspectiveCamera(62, 1, 0.12, 175)
camera.rotation.order = 'YXZ'
let renderer
try {
  renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
} catch (error) {
  document.body.classList.add('ready')
  document.querySelector('p').textContent = '请使用支持 WebGL 2 的浏览器，并开启硬件加速。'
  throw error
}
const pipeline = makePipeline(renderer, scene, camera)
T.DefaultLoadingManager.onLoad = () => pipeline.invalidate()
const snow = await build().catch((error) => {
  document.body.classList.add('ready')
  document.querySelector('p').textContent = '广场资源加载失败，请刷新页面重试。'
  throw error
})
async function build() {
  const batch = new Batch()
  const plaza = new T.Group()
  const street = new Batch()
  const snow = await buildPlaza(plaza, street, scene)
  street.finish(plaza)
  // Move the street away from the orbit, keeping the front perspective.
  plaza.scale.setScalar(1.8)
  plaza.position.z = -15.84 * 0.8
  scene.add(plaza)
  buildTree(tree, batch)
  batch.finish(tree)
  return snow
}
function resize() {
  const w = innerWidth,
    h = innerHeight
  const dpr = Math.min(
    2,
    devicePixelRatio,
    Math.sqrt((matchMedia('(pointer: coarse)').matches ? 1550000 : 2800000) / (w * h)),
  )
  pipeline.resize(w, h, dpr)
  camera.aspect = w / h
  // A more slender silhouette keeps the outer arches visible in portrait.
  const radius = 1 - 0.14 * T.MathUtils.clamp((0.73 - camera.aspect) / 0.27, 0, 1)
  tree.scale.set(radius, 1, radius)
}
addEventListener('resize', resize)
resize()

const crowd = buildCrowd(scene)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
// Start a few steps into the same walk on tall screens so both partners fit.
let walkTime = camera.aspect < 0.71 ? 2.7 : 0
const update = controls(canvas, camera, snow)
let last = performance.now()
function frame(t) {
  const dt = Math.max(0, Math.min((t - last) * 0.001, 0.08))
  last = t
  uniforms.time.value += dt
  update(dt)
  if (!reducedMotion.matches) walkTime += dt
  crowd(walkTime)
  pipeline.render(walkTime)
  if (!document.body.classList.contains('ready')) document.body.classList.add('ready')
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
