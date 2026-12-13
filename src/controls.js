import { clamp } from 'three/src/math/MathUtils.js'
import { uniforms } from './model'
import { musicBox } from './audio'

export function controls(canvas, camera, snow) {
  const get = (id) => document.getElementById(id)
  const sound = musicBox()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let angle = 0,
    elevation = 0,
    zoom = 1,
    orbit = false,
    tilt = 0
  let yaw = 0,
    lift = 0,
    lens = 1,
    pan = 0
  const pressed = (id, value) => get(id).setAttribute('aria-pressed', String(value))
  function icon(id, on, text) {
    pressed(id, on)
    get(id).setAttribute('aria-label', text)
    get(id).title = text
  }
  function spin(on) {
    orbit = on
    pressed('orbit', on)
  }
  function reset() {
    spin(false)
    yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw))
    angle = elevation = tilt = 0
    zoom = 1
  }
  function snowfall(on) {
    snow.visible = on
    pressed('snow', on)
  }
  function magnify(rate, center = 0) {
    const before = zoom
    zoom = clamp(zoom * rate, 0.76, 3.7)
    tilt = clamp(tilt + center * (1 / before - 1 / zoom), -0.62, 0.62)
    if (zoom <= 1) tilt = 0
  }
  get('reset').onclick = reset
  get('orbit').onclick = () => spin(!orbit)
  get('snow').onclick = () => snowfall(!snow.visible)
  if (reduced) snowfall(false)
  get('music').onclick = async () => {
    const on = await sound.toggle()
    icon('music', on, on ? '暂停音乐' : '播放音乐')
  }
  if (!document.fullscreenEnabled) get('full').hidden = true
  get('full').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement
    icon('full', on, on ? '退出全屏' : '全屏')
  })

  const fingers = new Map()
  let tap = null
  function pinch() {
    const [a, b] = [...fingers.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    tap = fingers.size === 1 ? [e.clientX, e.clientY] : null
  }
  canvas.onpointermove = (e) => {
    const prev = fingers.get(e.pointerId)
    if (!prev) return
    const x = e.clientX,
      y = e.clientY
    const dx = x - prev.x,
      dy = y - prev.y
    if (tap && Math.hypot(x - tap[0], y - tap[1]) < 4) return
    tap = null
    spin(false)
    const dist = fingers.size === 2 ? pinch() : 0
    fingers.set(e.pointerId, { x, y })
    if (dist > 0) {
      magnify(pinch() / dist)
    } else {
      angle -= (dx * 4.6) / Math.min(innerWidth * 1.2, innerHeight) / Math.sqrt(zoom)
      if (zoom > 1.12) tilt = clamp(tilt + (dy * 1.15) / innerHeight / zoom, -0.62, 0.62)
      else elevation = clamp(elevation + (dy * 1.8) / innerHeight, 0, 1.16)
    }
  }
  canvas.onpointerup = (e) => {
    if (tap) {
      const fraction = 0.5 - e.clientY / innerHeight
      const pitch = camera.rotation.x + Math.atan(fraction * 2 * Math.tan((camera.fov * Math.PI) / 360))
      const distance = Math.hypot(camera.position.x, camera.position.z)
      uniforms.level.value = clamp(camera.position.y + (distance - 3) * Math.tan(pitch), 0, 14.6)
      uniforms.flash.value = uniforms.time.value
      sound.chime()
    }
    fingers.delete(e.pointerId)
    tap = null
  }
  canvas.onlostpointercapture = (e) => {
    fingers.delete(e.pointerId)
    tap = null
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      magnify(
        Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.044 : e.ctrlKey ? 0.009 : 0.0015)),
        (0.5 - e.clientY / innerHeight) * 1.05,
      )
    },
    { passive: false },
  )
  addEventListener('keydown', (e) => {
    if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    switch (e.key) {
      case 'ArrowLeft':
        spin(false)
        angle -= 0.13
        break
      case 'ArrowRight':
        spin(false)
        angle += 0.13
        break
      case 'ArrowUp':
        elevation = clamp(elevation + 0.08, 0, 1.16)
        break
      case 'ArrowDown':
        elevation = clamp(elevation - 0.08, 0, 1.16)
        break
      case 'Home':
      case 'r':
        reset()
        break
      case '+':
      case '=':
        magnify(1.13)
        break
      case '-':
        magnify(1 / 1.13)
        break
      case ' ':
        spin(!orbit)
        break
      default:
        return
    }
    e.preventDefault()
  })
  const approach = (value, goal, k) =>
    Math.abs(goal - value) < 0.00005 ? goal : value + (goal - value) * k
  return (dt) => {
    if (orbit) angle += dt * 0.143
    const k = reduced ? 1 : 1 - Math.exp(-dt * 10)
    yaw = approach(yaw, angle, k)
    lift = approach(lift, elevation, k)
    lens = approach(lens, zoom, k)
    pan = approach(pan, tilt, k)
    // The pedestrian street is narrower on its east and west sides.
    const s = Math.sin(yaw),
      c = Math.cos(yaw)
    const width = 15.08 + Math.min(3.15, lift * 4.3)
    const d = 15.84 / Math.pow(1 + ((15.84 * Math.abs(s)) / width) ** 8, 1 / 8)
    const dist = d * Math.cos(lift)
    const y = 1.05 + Math.sin(lift) * 16
    const top = Math.atan2(17.8 - y, dist)
    const bottom = Math.atan2(-y, dist - 5.96)
    const narrow = clamp((0.815 - camera.aspect) / 0.39, 0, 1)
    const short = clamp((620 - innerHeight) / 260, 0, 1)
    const occupancy = 0.822 - 0.267 * narrow - 0.07 * short
    const half = Math.atan(Math.tan((top - bottom) * 0.5) / occupancy)
    const pitch = (top + bottom) * 0.5 - 0.051 * (1 - narrow * 0.8) - short * 0.028
    camera.position.set(dist * s, y, dist * c)
    camera.rotation.set(pitch + pan, yaw, 0, 'YXZ')
    camera.fov = clamp((2 * Math.atan(Math.tan(half) / lens) * 180) / Math.PI, 12, 133)
    camera.updateProjectionMatrix()
  }
}
