import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Scene lighting is authored in display RGB with extended range for the glow pass.
T.ColorManagement.enabled = false
let seed = 92386
export function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
export const tau = Math.PI * 2
export const vec = (x, y, z) => new T.Vector3(x, y, z)
export const polar = (a, r, y) => vec(Math.sin(a) * r, y, Math.cos(a) * r)
export const color = (value, strength = 1) => new T.Color(value).multiplyScalar(strength)
export const ivory = color(0xffdc8f, 1.65),
  white = color(0xfff4d6, 1.48)
export const brass = color(0xb77d3e),
  bronze = color(0x694830),
  gold = color(0xffbf51)
export const uniforms = {
  time: { value: 0 },
  scale: { value: 700 },
  flash: { value: -10 },
  level: { value: 0 },
}

const metal = new T.ShaderMaterial({
  vertexShader: `
    varying vec3 tint, n, v;
    void main(){
      vec3 pos = position;
      vec3 norm = normal;
      #ifdef USE_INSTANCING
        tint = instanceColor;
        pos = (instanceMatrix * vec4(position,1.)).xyz;
        norm = mat3(instanceMatrix) * norm;
      #else
        tint = color;
      #endif
      vec4 mv = modelViewMatrix * vec4(pos,1.);
      v = -mv.xyz;
      n = normalize(normalMatrix * norm);
      gl_Position = projectionMatrix * mv;
    }`,
  vertexColors: true,
  fragmentShader: `
    varying vec3 tint, n, v;
    void main(){
      vec3 N=normalize(n), V=normalize(v);
      vec3 R=reflect(-V,N);
      float f=1.-max(0.,dot(N,V));
      float u=atan(R.x,R.z);
      float a=sin(8.*u+3.*R.y)*.5+.5;
      float strip=pow(a,40.)*smoothstep(-.65,-.3,R.y);
      float top=smoothstep(.15,.75,R.y);
      float bottom=smoothstep(.38,.8,-R.y);
      float shine=pow(max(0.,dot(R,normalize(vec3(-.43,.72,.52)))),35.);
      float window=step(-.33,R.y)*step(R.y,.06)*(.2+.6*a);
      vec3 c=tint*(.34+.49*top+bottom*.74+window*.54+strip*.29+f*.6);
      c+=vec3(1.,.86,.59)*(1.12*shine+.19*strip+.15*bottom+pow(f,4.)*.52);
      gl_FragColor=vec4(c,1.);
    }`,
})
const lit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
const unitBox = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 14, 10)
export class Batch {
  constructor() {
    this.pieces = [[], []]
    this.balls = [[], []]
    this.lights = []
  }
  add(geometry, c, isMetal = false) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.deleteAttribute('uv')
    const count = g.attributes.position.count
    const rgb = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) c.toArray(rgb, i * 3)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    this.pieces[+isMetal].push(g)
  }
  box(p, w, h, d, c, rotation = 0, isMetal = false, tilt = 0) {
    this.add(
      unitBox
        .clone()
        .scale(w, h, d)
        .rotateX(tilt)
        .rotateY(rotation)
        .translate(...p),
      c,
      isMetal,
    )
  }
  tube(path, r, c, isMetal = false, sides = 7, segments = path.length - 1) {
    const curve = new T.CatmullRomCurve3(path)
    const g = new T.TubeGeometry(curve, segments, r, sides, false)
    this.add(g, c, isMetal)
  }
  ball(p, r, c, isMetal = true) {
    this.balls[+isMetal].push([p, r, c])
  }
  point(p, r, c) {
    this.lights.push([...p, r, c.r, c.g, c.b, random() * 100])
  }
  finish(scene) {
    for (let i = 0; i < 2; i++) {
      if (this.pieces[i].length) {
        const mesh = new T.Mesh(mergeGeometries(this.pieces[i]), i ? metal : lit)
        scene.add(mesh)
      }
      const list = this.balls[i]
      if (!list.length) continue
      const mat = i ? metal : new T.MeshBasicMaterial()
      const mesh = new T.InstancedMesh(sphere, mat, list.length)
      // Non-instanced meshes use vertex colors, spheres use instance colors.
      if (i) mesh.material = Object.assign(metal.clone(), { vertexColors: false })
      const m = new T.Matrix4()
      list.forEach(([p, r, c], j) => {
        mesh.setMatrixAt(j, m.makeScale(r, r, r).setPosition(p))
        mesh.setColorAt(j, c)
      })
      scene.add(mesh)
    }
    if (this.lights.length) scene.add(lightCloud(this.lights))
  }
}
function lightCloud(lights) {
  const buffer = new T.InterleavedBuffer(new Float32Array(lights.flat()), 8)
  const geo = new T.BufferGeometry()
  for (const [name, size, offset] of [
    ['position', 3, 0],
    ['size', 1, 3],
    ['tint', 3, 4],
    ['phase', 1, 7],
  ])
    geo.setAttribute(name, new T.InterleavedBufferAttribute(buffer, size, offset))
  return new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
      uniform float time,scale,flash,level;
      attribute float size,phase;
      attribute vec3 tint;
      varying vec3 glow;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        float t=.5+.5*sin(phase+time*(1.3+fract(phase)*1.8));
        float pulse=pow(t,16.)*step(.72,fract(phase*3.));
        float age=time-flash;
        float wave=age<3.?1.-smoothstep(.0,1.6,abs(abs(position.y-level)-age*10.)):0.;
        float px=size*scale/(-mv.z)*(1.+pulse*.7+wave);
        gl_PointSize=clamp(px,1.6,40.);
        glow=tint*(.67+.32*t+.65*pulse+wave*.9)*min(1.,px/1.6);
      }`,
      fragmentShader: `
      varying vec3 glow;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        float k=1.-smoothstep(.02,.32,d);
        gl_FragColor=vec4(glow*(k+.25*exp(-4.*d)),1.);
      }`,
    }),
  )
}
