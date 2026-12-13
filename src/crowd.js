import * as T from 'three'
import { vec, tau } from './model.js'
import { characterGeometry, winterMaterial } from './wardrobe.js'

const down = vec(0, -1, 0)
const direction = vec(),
  axis = vec(),
  bend = vec(),
  joint = vec()
const q = new T.Quaternion(),
  rotation = new T.Euler(),
  scale = vec(1, 1, 1)
const start = vec(),
  target = vec()

function bone(matrix, a, b, length) {
  direction.subVectors(b, a)
  scale.set(1, direction.length() / length, 1)
  q.setFromUnitVectors(down, direction.normalize())
  matrix.compose(a, q, scale)
}

// Two-link IK. Knees flex toward the direction of travel, elbows backward.
function limb(pose, k, a, b, upper, lower, forward) {
  axis.subVectors(b, a)
  const d = axis.length()
  axis.normalize()
  const proj = (d * d + upper * upper - lower * lower) / (2 * d)
  bend
    .set(0, 0, forward)
    .addScaledVector(axis, -forward * axis.z)
    .normalize()
  joint
    .copy(a)
    .addScaledVector(axis, proj)
    .addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - proj * proj)))
  bone(pose[k], a, joint, upper)
  bone(pose[k + 1], joint, b, lower)
}

const geometryCache = new Map()
function walker(scene, index, size, partner, phase) {
  if (!geometryCache.has(index)) geometryCache.set(index, characterGeometry(index))
  const pose = Array.from({ length: 14 }, () => new T.Matrix4())
  const geometry = geometryCache.get(index)
  const mesh = new T.Mesh(geometry, winterMaterial(pose, geometry.userData.hem))
  mesh.scale.setScalar(size)
  mesh.name = '行人 ' + index
  scene.add(mesh)
  const stride = 1.08 + 0.085 * Math.sin(index * 2.4)
  mesh.userData.partnerSide = partner
  const feet = [vec(), vec()]
  function move(x, z, angle, travel, time, gripHeight, gripZ) {
    mesh.position.set(x, 0, z)
    mesh.rotation.y = angle
    const cycle = (phase + travel / (size * stride)) % 1
    const swing = Math.cos(tau * cycle)
    const height = 0.902 + 0.037 * (1 - swing * swing)
    const sway = 0.026 * Math.sin(tau * cycle)
    pose[0]
      .makeRotationFromEuler(rotation.set(0.046, -swing * 0.103, -sway * 0.76))
      .setPosition(sway, height, 0)
    const look = partner
      ? partner * (0.13 + 0.64 * Math.pow(0.5 + 0.5 * Math.sin(time * 0.76 + phase * 6), 3))
      : 0.42 * Math.sin(time * 0.49 + phase * 21)
    pose[1]
      .makeRotationFromEuler(
        rotation.set(-0.08 - 0.07 * Math.sin(time * 0.78 + phase * 4), look, 0.5 * sway),
      )
      .setPosition(sway * 1.4, height + 0.579, 0.029)

    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1,
        k = 2 + 6 * i
      const step = (cycle + i * 0.5) % 1
      const u = Math.max(0, (step - 0.56) / 0.44)
      const lift = Math.sin(u * Math.PI)
      // The stance foot moves backward at the same speed as the hips advance.
      const reach = stride * (0.28 - step + u * u * (3 - 2 * u))
      const pitch = 0.38 * lift * (1 - u)
      start.set(side * 0.089 + sway, height, -side * 0.018 * swing)
      target.set(side * 0.099, 0.09 + 0.091 * lift, reach)
      limb(pose, k, start, target, 0.441, 0.428, 1)
      pose[k + 2].makeRotationFromEuler(rotation.set(pitch, side * 0.08, 0)).setPosition(target)
      feet[i].copy(target)

      start.set(side * 0.184, 0.458, 0).applyMatrix4(pose[0])
      if (side === partner) {
        target.set((side * 0.357) / size, gripHeight / size, gripZ / size)
      } else {
        const arc = side * swing
        target.set(side * 0.262 + sway, height - 0.153 + 0.053 * arc * arc, 0.05 + 0.215 * arc)
      }
      // Wrist sits slightly higher than the mitten's centre.
      pose[k + 5].makeRotationX(-0.15).setPosition(target)
      target.y += 0.043
      limb(pose, k + 3, start, target, 0.305, 0.284, -1)
    }
  }
  return { move, mesh, feet }
}

// Separate circular lanes keep opposing groups apart. The shopfront walkers
// follow side loops inside the camera orbit so they never cross the front camera.
const routes = [
  {
    radius: 7.02,
    speed: 0.83,
    groups: [
      [-0.78, 0, 1.045, 1, 0.946],
      [0.96, 4, 0.974],
      [2.03, 8, 0.933, 3, 1.022],
      [3.35, 6, 0.99],
      [4.61, 7, 1.052],
    ],
  },
  {
    radius: 8.92,
    speed: -1.02,
    groups: [
      [1.34, 2, 0.94, 3, 1.04],
      [2.18, 9, 0.976],
      [2.93, 11, 1.01],
      [3.43, 4, 1.021, 10, 0.966],
      [4.42, 5, 0.937],
      [4.86, 6, 1.017],
    ],
  },
]
function lane(scene, { radius, speed, groups }, actors) {
  const sign = Math.sign(speed)
  const walkers = groups.map(([initial, look, height, second, secondHeight], i) => {
    const paired = second !== undefined
    const members = [walker(scene, look, height, paired ? 1 : 0, 0.34 * i)]
    if (paired) members.push(walker(scene, second, secondHeight, -1, 0.34 * i + 0.08))
    actors.push(...members)
    return {
      members,
      initial,
      phase: i * 2.4 + radius,
      grip: paired ? 0.762 * (height + secondHeight) * 0.5 : 0,
    }
  })
  return (time) => {
    for (const group of walkers) {
      const { members, initial, phase, grip } = group
      const delay = Math.sin(0.47 * time + phase)
      const angle = initial + (speed * time + 0.21 * delay) / radius
      const advance = Math.abs(speed * time + 0.21 * (delay - Math.sin(phase)))
      const facing = angle + sign * Math.PI * 0.5
      const y = grip + 0.024 * Math.sin(time * 4.63 + phase)
      const z = 0.081 + 0.062 * Math.sin(time * 4.63 + phase)
      for (let i = 0; i < members.length; i++) {
        const r = radius + (members.length === 2 ? sign * (0.357 - i * 0.714) : 0)
        members[i].move(
          Math.sin(angle) * r,
          Math.cos(angle) * r,
          facing,
          (advance * r) / radius,
          time,
          y,
          z,
        )
      }
    }
  }
}

function shoppingStreet(scene, side, actors) {
  const center = side * 11.91
  const path = new T.CatmullRomCurve3(
    [
      vec(center - 1.18, 0, -4.22),
      vec(center - 1.18, 0, 1.9),
      vec(center, 0, 4.3),
      vec(center + 1.18, 0, 1.9),
      vec(center + 1.18, 0, -4.22),
      vec(center, 0, -6.32),
    ],
    true,
  )
  const length = path.getLength()
  const point = vec(),
    direction = vec()
  const walkers = (side > 0 ? [5, 11, 0, 9, 8] : [2, 7, 10, 4, 3]).map((id, i) => {
    const person = walker(scene, id, 0.923 + (0.104 * (i % 3)) / 2, 0, i * 0.31)
    actors.push(person)
    return person
  })
  const offsets = [0.01, 0.25, 0.34, 0.62, 0.79]
  return (time) => {
    for (let i = 0; i < walkers.length; i++) {
      const speed = 1.13 + 0.11 * side
      const u = (offsets[i] + (speed * time) / length + (side > 0 ? 0.12 : 0)) % 1
      path.getPointAt(u, point)
      path.getTangentAt(u, direction)
      walkers[i].move(point.x, point.z, Math.atan2(direction.x, direction.z), speed * time, time)
    }
  }
}

function contactShadows(scene, actors) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 vUv;
      void main(){
        vUv=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 vUv;
      void main(){
        float r=dot(vUv,vUv);
        gl_FragColor=vec4(.015,.009,.03,.78*exp(-3.8*r)*(1.-smoothstep(.63,1.,r)));
      }`,
  })
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    material,
    actors.length * 3,
  )
  shadows.frustumCulled = false
  scene.add(shadows)
  const m = new T.Matrix4(),
    p = vec()
  return () => {
    let index = 0
    for (const { mesh, feet } of actors) {
      mesh.updateMatrix()
      for (const foot of feet) {
        p.copy(foot).applyMatrix4(mesh.matrix)
        m.makeRotationY(mesh.rotation.y).scale(scale.set(0.37, 1, 0.57))
        shadows.setMatrixAt(index++, m.setPosition(p.x, 0.006, p.z))
      }
      p.copy(mesh.position).multiplyScalar(1.056)
      m.makeRotationY(Math.atan2(p.x, p.z)).scale(scale.set(0.98, 1, 2.6))
      shadows.setMatrixAt(index++, m.setPosition(p.x, 0.004, p.z))
    }
    shadows.instanceMatrix.needsUpdate = true
  }
}

export function buildCrowd(scene) {
  const actors = []
  const update = routes.map((route) => lane(scene, route, actors))
  for (const side of [-1, 1]) update.push(shoppingStreet(scene, side, actors))
  const shadow = contactShadows(scene, actors)
  return (time) => {
    for (const walk of update) walk(time)
    shadow()
  }
}
