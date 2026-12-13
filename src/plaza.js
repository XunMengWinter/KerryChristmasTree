import * as T from 'three'
import { vec, polar, tau, random, color, brass, bronze, ivory, uniforms } from './model'

async function shops(scene, b) {
  const tex = await new T.TextureLoader().loadAsync('./plaza.jpg')
  tex.anisotropy = 8
  const mats = [0, 1].map((side) => {
    const map = tex.clone()
    map.offset.x = side * 0.5 + 0.002
    map.repeat.x = 0.496
    return new T.MeshBasicMaterial({ map, color: side ? 0xe1dfe8 : 0xb4abbc })
  })
  const stone = color(0x25212b)
  function facade(a, center, w, h, glass, secondary = false) {
    const at = (x, y, z) =>
      vec(x, y, z)
        .applyAxisAngle(vec(0, 1, 0), a)
        .add(center)
    b.box(at(0, h / 2, -4.07), w, h, 8, stone, a)
    const plane = new T.Mesh(new T.PlaneGeometry(w, h), mats[+glass])
    if (secondary && !glass) {
      const map = plane.material.map.clone()
      map.repeat.x = 0.175
      map.offset.x = 0.32
      plane.material = new T.MeshBasicMaterial({ map, color: 0x998998 })
    }
    plane.rotation.y = a
    plane.position.copy(at(0, h / 2, 0))
    scene.add(plane)
    if (glass) {
      for (const t of [0.008, 0.092, 0.184, 0.28, 0.386, 0.501, 0.607, 0.708, 0.812, 0.906, 0.993]) {
        const x = (t - 0.5) * w
        b.box(at(x, h * 0.63, 0.055), 0.115, h * 0.74, 0.14, stone, a)
        b.box(at(x, h * 0.64, 0.131), 0.045, h * 0.708, 0.015, color(0xffc678, 1.3), a)
      }
      b.box(at(0, h * 0.247, 0.08), w, 0.19, 0.32, stone, a)
      for (const t of [0.022, 0.365, 0.58, 0.79, 0.992]) {
        b.add(
          new T.CylinderGeometry(0.23, 0.23, h * 0.24, 20).translate(...at(w * (t - 0.5), h * 0.12, 0.25)),
          color(0x48373a),
          true,
        )
      }
    } else if (!secondary) {
      const sign = document.createElement('canvas')
      sign.width = 1024
      sign.height = 328
      const ink = sign.getContext('2d')
      ink.fillStyle = '#211717'
      ink.fillRect(0, 0, 1024, 328)
      ink.fillStyle = '#ffedc9'
      ink.textAlign = 'center'
      ink.font = '86px "PingFang SC",sans-serif'
      ink.fillText('杭 州 嘉 里 中 心', 512, 146)
      ink.font = '64px Georgia,serif'
      ink.fillText('K E R R Y   C E N T R E', 512, 247)
      const map = new T.CanvasTexture(sign)
      map.anisotropy = 8
      const name = new T.Mesh(new T.PlaneGeometry(w * 0.31, h * 0.136), new T.MeshBasicMaterial({ map }))
      name.rotation.y = a
      name.position.copy(at(0, h * 0.331, 0.04))
      scene.add(name)
      for (let j = 0; j < 5; j++) {
        const x = ([0.094, 0.264, 0.5, 0.735, 0.9][j] - 0.5) * w,
          width = (j === 2 ? 0.24 : 0.13) * w
        b.box(at(x, h * 0.192, 0.53), width, 0.1, 1.25, color(0x661126), a, false, 0.29)
        b.box(at(x, h * 0.182, 1.092), width, 0.16, 0.09, color(0x44091b), a)
        b.box(at(x, h * 0.185, 1.085), width, 0.025, 0.09, brass, a)
        b.box(at(((j - 2) * w) / 6, h * 0.825, 0.09), 0.075, 0.82, 0.16, color(0xffcb72, 1.7), a)
      }
      for (const t of [0.027, 0.34, 0.39, 0.61, 0.66, 0.798, 0.83, 0.974]) {
        b.box(at(w * (t - 0.5), h * 0.459, 0.08), 0.114, h * 0.418, 0.19, stone, a)
      }
    }
  }
  facade(Math.PI / 2, vec(-12.8, 0, -3.6), 24, 16.9, false)
  facade(-Math.PI / 2, vec(12.4, 0, -5), 25, 12.7, true)
  facade(-Math.PI * 0.74, vec(16.6, 0, 12), 12.5, 12.7, true)
  facade(Math.PI * 0.74, vec(-16.95, 0, 12.9), 12.5, 16.9, true)
  facade(Math.PI, vec(-9.8, 0, 23), 21, 13.5, true)
  facade(Math.PI, vec(11, 0, 23), 20.6, 16.2, false, true)
  for (const s of [-1, 1]) facade(-s * 0.58, vec(s * 13.3, 0, -22.4), 18, s < 0 ? 15.2 : 16.8, s > 0, true)

  // A second, dimmer layer of towers behind the street.
  const dark = color(0x1a1826)
  for (let j = 0; j < 30; j++) {
    const a = (j * tau) / 30,
      r = 44 + random() * 14,
      h = 8 + random() * 16
    b.box(polar(a, r, h / 2), 11, h, 10, dark, a)
    for (let k = 0; k < 12; k++)
      for (let y = 2; y < h - 0.6; y += 1.1) {
        if (random() < 0.52) continue
        b.box(
          polar(a + (k - 5.5) * 0.015, r - 5.34, y),
          0.29,
          0.46,
          0.09,
          color(random() < 0.7 ? 0xffb77b : 0xafbddf, 0.12 + random() * 0.22),
          a,
        )
      }
  }
}

function street(b) {
  function sapling(x, z, h) {
    const root = vec(x, 0.56, z)
    const bark = color(0x291c20)
    b.add(new T.CylinderGeometry(0.76, 0.66, 0.54, 32).translate(x, 0.27, z), bronze, true)
    b.add(new T.CylinderGeometry(0.78, 0.78, 0.045, 32).translate(x, 0.45, z), ivory)
    b.add(new T.CylinderGeometry(0.71, 0.71, 0.33, 32).translate(x, 0.65, z), color(0x1b2213))
    function branch(p, dir, r, level) {
      const end = p.clone().add(dir)
      const mid = p
        .clone()
        .lerp(end, 0.53)
        .add(polar(random() * tau, 0.09, 0))
      b.tube([p, mid, end], r, bark, false, 5)
      for (let k = 0; k < dir.length() * 20; k++) {
        const t = random(),
          light = t < 0.5 ? p.clone().lerp(mid, t * 2) : mid.clone().lerp(end, 2 * t - 1)
        b.point(
          light.add(polar(random() * tau, r + 0.024, 0)),
          0.083 + random() * 0.071,
          color(0xffac34, 1.75 + random() * 0.8),
        )
      }
      if (level > 0) {
        const a = random() * tau
        for (let i = 0; i < 3; i++) {
          const d = polar(a + (i * tau) / 3, h * (0.08 + random() * 0.114), h * (0.1 + random() * 0.15))
          branch(
            end,
            d.addScaledVector(dir, 0.22).multiplyScalar(level === 1 ? 0.67 : 1),
            r * 0.56,
            level - 1,
          )
        }
      }
    }
    branch(root, vec(0.06, h * 0.31, 0), 0.085, 3)
  }
  for (const side of [-1, 1]) {
    for (const z of [-22, -15, -8, 0, 7, 14])
      sapling(side * (10.15 + random() * 0.6), z, 3.85 + random() * 1.1)
    for (let z = -21; z < 18; z += 3.9) {
      const x = 9.25 * side
      b.box(vec(x, 0.34, z), 0.22, 0.68, 0.22, bronze, 0, true)
      b.box(vec(x, 0.355, z), 0.226, 0.43, 0.226, ivory)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) b.box(vec(x + 0.108 * i, 0.355, z + 0.108 * j), 0.038, 0.47, 0.038, bronze)
    }
  }
  for (let i = -2; i <= 2; i++) sapling(i * 4.2, 19, 3.5 + random())
}

function sky(scene) {
  scene.add(
    new T.Mesh(
      new T.SphereGeometry(115, 48, 32),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        vertexShader: `
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
        fragmentShader: `
      varying vec3 direction;
      void main(){
        vec3 d=normalize(direction);
        float haze=exp(-3.8*max(0.,d.y));
        vec3 rgb=mix(vec3(.032,.031,.084),vec3(.28,.245,.313),haze);
        gl_FragColor=vec4(rgb,1.);
      }`,
      }),
    ),
  )
}
export function snowfall(scene) {
  const flakes = []
  for (let i = 0; i < 9700; i++) flakes.push(random() * 56 - 28, random() * 28, random() * 56 - 28)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(flakes, 3))
  const snow = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float time,scale;
      varying float fade;
      void main(){
        vec3 p=position;
        float a=fract(p.z*14.17+p.x*87.13);
        p.y=mod(p.y-time*(.48+a*.6),28.);
        p.x+=.5*sin(time*.74+p.z)+.23*cos(time*.53+p.y);
        p.z+=.35*sin(p.x+time*.46);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float d=-mv.z;
        gl_PointSize=clamp((.016+.046*a*a)*scale/d,1.,10.);
        fade=smoothstep(.6,4.,d)*(1.-smoothstep(20.,44.,d))*(.28+.52*a)*smoothstep(.0,.6,p.y);
      }`,
      fragmentShader: `
      varying float fade;
      void main(){
        float k=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.91,.94,1.,fade*k);
      }`,
    }),
  )
  snow.frustumCulled = false
  scene.add(snow)
  return snow
}
export async function buildPlaza(scene, b, world) {
  sky(world)
  await shops(scene, b)
  street(b)
  return snowfall(world)
}
