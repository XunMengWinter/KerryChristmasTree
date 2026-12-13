import * as T from 'three'
import { tau, vec } from './model.js'

// Each character is one indexed mesh. The attribute identifies the local
// coordinate system for each garment, so the pose can change in one draw.
class Tailor {
  positions = []
  colors = []
  joints = []
  indices = []
  joint = 0
  hem = 0

  ring(rows, tint, sides = 18, folds = 0, baseX = 0) {
    const rgb = new T.Color(tint)
    let start = this.joints.length
    for (const [j, [y, w, d, z = 0, shade = 1]] of rows.entries()) {
      for (let i = 0; i < sides; i++) {
        const a = (tau * i) / sides
        const fold = folds * (Math.sin(a * 7 + j * 0.27) + 0.4 * Math.sin(a * 11 - j * 0.35))
        this.positions.push(baseX + w * Math.sin(a) * (1 + fold), y, d * Math.cos(a) * (1 + fold) + z)
        this.colors.push(rgb.r * shade, rgb.g * shade, rgb.b * shade)
        this.joints.push(this.joint)
        if (!j) continue
        const k = start + i,
          n = start + ((i + 1) % sides)
        this.indices.push(k - sides, n - sides, k, k, n - sides, n)
      }
      start += sides
    }
  }
  detail(g, tint) {
    const c = new T.Color(tint),
      first = this.joints.length
    for (const v of g.attributes.position.array) this.positions.push(v)
    for (let i = 0; i < g.attributes.position.count; i++) {
      this.colors.push(c.r, c.g, c.b)
      this.joints.push(this.joint)
    }
    for (const index of g.index.array) this.indices.push(index + first)
  }
  oval(x, y, z, w, h, d, tint, roll = 0) {
    this.detail(new T.SphereGeometry(1, 12, 9).scale(w, h, d).rotateZ(roll).translate(x, y, z), tint)
  }
  seam(points, size, tint) {
    const curve = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
    this.detail(new T.TubeGeometry(curve, points.length * 2, size, 5, false), tint)
  }
  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('joint', new T.Uint8BufferAttribute(this.joints, 1))
    g.userData.hem = this.hem
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.boundingSphere = new T.Sphere(vec(0, 0.94, 0), 1.14)
    return g
  }
}

const leather = 0x352327
const wool = 0xffe6c3
const metal = 0xe4b56d
const ink = 0x1b1921
// coat, scarf, trousers, hair, complexion, cut, hat, accessory
const looks = [
  [0x273246, 0x974337, 0x262537, 0x20181a, 0xd29a7b, 'parka', 'none', 'pack'],
  [0xf2d6b6, 0xc12838, 0x482c34, 0x50251b, 0xf4bf9f, 'wrap', 'pom', 'bag'],
  [0x922537, 0xffe2b4, 0x242029, 0x1e1515, 0xe9b79a, 'wrap', 'beret', 'bag'],
  [0xa5754e, 0x272a30, 0x27222a, 0x442c1e, 0xc98562, 'coat', 'none', 'none'],
  [0x23443c, 0xd2953e, 0x28354b, 0x221413, 0xe2ad8c, 'parka', 'knit', 'pack'],
  [0xe4e0d2, 0x507585, 0x293041, 0x2e1e18, 0xe8b698, 'puffer', 'knit', 'none'],
  [0x37476a, 0xc66f53, 0x1d1c24, 0x241716, 0x9f624a, 'puffer', 'none', 'bag'],
  [0x282329, 0xe0c3a5, 0x373139, 0x241a1b, 0xf0b29a, 'coat', 'none', 'none'],
  [0x84645e, 0xf2cbad, 0x393039, 0x7f4c2e, 0xf3b899, 'wrap', 'knit', 'none'],
  [0xd18e37, 0x502d20, 0x363849, 0x191416, 0xc38872, 'parka', 'none', 'none'],
  [0x523442, 0xead7d0, 0x2c2432, 0x311e21, 0xf2bf9b, 'wrap', 'none', 'bag'],
  [0x607680, 0x272238, 0x3f3031, 0x362422, 0xbf856c, 'puffer', 'pom', 'pack'],
]

function head(b, skin, hair, hat, scarf, long) {
  b.joint = 1
  b.ring(
    [
      [-0.016, 0.024, 0.03, 0.051],
      [0, 0.053, 0.063, 0.027],
      [0.028, 0.066, 0.081, 0.018],
      [0.052, 0.077, 0.095, 0.007],
      [0.086, 0.084, 0.101],
      [0.132, 0.085, 0.099, -0.004],
      [0.177, 0.077, 0.09, -0.005],
      [0.218, 0.041, 0.054],
      [0.225, 0, 0],
    ],
    skin,
    26,
  )
  b.oval(0, 0.089, 0.098, 0.011, 0.024, 0.012, skin)
  b.oval(0, 0.074, 0.105, 0.014, 0.009, 0.012, skin)
  b.seam(
    [
      [-0.022, 0.043, 0.099],
      [0, 0.04, 0.103],
      [0.022, 0.043, 0.099],
    ],
    0.0036,
    0x9c4840,
  )
  for (const s of [-1, 1]) {
    b.oval(s * 0.082, 0.088, -0.007, 0.014, 0.026, 0.019, skin)
    b.oval(s * 0.034, 0.103, 0.091, 0.015, 0.005, 0.005, 0xcaa695)
    b.oval(s * 0.034, 0.103, 0.094, 0.005, 0.005, 0.004, 0x302129)
    b.seam(
      [
        [s * 0.022, 0.105, 0.097],
        [s * 0.034, 0.108, 0.095],
        [s * 0.048, 0.107, 0.085],
      ],
      0.0024,
      hair,
    )
    b.oval(s * 0.034, 0.117, 0.091, 0.02, 0.0038, 0.005, hair, -s * 0.09)
    if (long) b.oval(s * 0.089, 0.065, -0.004, 0.005, 0.008, 0.005, metal)
  }
  b.oval(0, 0.136, -0.04, 0.093, 0.116, 0.077, hair)
  b.oval(0.001, 0.191, -0.004, 0.095, 0.066, 0.114, hair)
  for (const s of [-1, 1]) {
    b.oval(0.077 * s, 0.135, -0.014, 0.016, 0.063, 0.071, hair)
    if (hat === 'none') b.oval(s * 0.049, 0.175, 0.063, 0.052, 0.032, 0.045, hair, s * 0.47)
    if (long) {
      b.oval(0.078 * s, 0.023, -0.066, 0.04, 0.144, 0.068, hair, s * 0.09)
      for (let i = 0; i < 5; i++) {
        const x = (0.01 + 0.018 * i) * s
        b.seam(
          [
            [x * 0.54, 0.166, -0.077],
            [x, 0.053, -0.117],
            [x * 1.18, -0.09, -0.139],
            [x * 1.4, -0.185 + 0.014 * i, -0.157],
          ],
          0.023,
          hair,
        )
      }
    }
  }
  if (hat === 'none') return
  if (hat === 'beret') {
    b.oval(-0.022, 0.204, 0, 0.127, 0.063, 0.126, scarf, 0.2)
    b.oval(-0.015, 0.264, 0, 0.01, 0.014, 0.01, scarf)
    return
  }
  const cap = hat === 'pom' ? wool : scarf
  b.ring(
    [
      [0.144, 0.103, 0.116],
      [0.151, 0.115, 0.126],
      [0.195, 0.115, 0.125],
      [0.198, 0.104, 0.117, 0, 0.66],
      [0.224, 0.104, 0.114, -0.005],
      [0.267, 0.081, 0.09, -0.016],
      [0.29, 0.039, 0.048, -0.029],
      [0.297, 0, 0, -0.03],
    ],
    cap,
    36,
    0.018,
  )
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28
    b.seam(
      [
        [0.114 * Math.sin(a), 0.155, 0.125 * Math.cos(a)],
        [0.114 * Math.sin(a), 0.191, 0.125 * Math.cos(a)],
      ],
      0.0027,
      cap,
    )
  }
  if (hat === 'pom') b.oval(0, 0.326, -0.037, 0.055, 0.053, 0.052, cap)
}

function jacket(b, coat, scarf, cut, accessory) {
  b.joint = 0
  const slim = cut === 'wrap',
    puffy = cut === 'puffer'
  const hem = slim ? -0.284 : cut === 'coat' ? -0.184 : -0.065
  b.hem = hem
  const width = slim ? 0.158 : 0.185
  const edge = slim ? 0.259 : width + 0.031
  const depth = hem < -0.1 ? 0.205 : 0.175
  const panels = [
    [hem, 0, 0],
    [hem, edge, depth, 0, 0.63],
    [hem + 0.014, edge, depth],
  ]
  if (hem < -0.1) panels.push([hem * 0.55, edge * 0.945, 0.185], [hem * 0.25, edge * 0.9, 0.165])
  if (puffy) {
    for (let i = 0; i < 5; i++) {
      const y = 0.025 + i * 0.091
      panels.push([y - 0.054, 0.194, 0.151, 0, 0.72], [y - 0.012, 0.221, 0.175], [y + 0.033, 0.206, 0.159])
    }
  } else {
    panels.push(
      [0.01, width + 0.051, 0.159],
      [0.13, width, 0.125],
      [0.19, width, 0.122],
      [0.31, width + 0.008, 0.135],
      [0.4, width + 0.01, 0.135],
    )
  }
  panels.push([0.47, width + 0.016, 0.115], [0.514, 0.164, 0.095], [0.542, 0.07, 0.078], [0.543, 0, 0])
  b.ring(panels, coat, 40, puffy ? 0.012 : 0.025)
  b.oval(0, 0.548, 0, 0.073, 0.096, 0.07, 0x885641)
  if (!puffy) {
    b.seam(
      [
        [0, hem, depth],
        [0, hem * 0.55, hem < -0.1 ? 0.185 : 0.161],
        [0, 0.06, 0.15],
        [0, 0.254, 0.134],
        [0, 0.4, 0.14],
      ],
      0.004,
      leather,
    )
    for (let y = 0.008; y < 0.41; y += 0.094)
      b.oval(0.013, y, y < 0.07 ? 0.159 : 0.141, 0.009, 0.009, 0.006, metal)
    for (const s of [-1, 1]) {
      b.seam(
        [
          [0.124 * s, 0.155, 0.093],
          [0.141 * s, 0.094, 0.094],
          [0.157 * s, 0.052, 0.091],
        ],
        0.009,
        leather,
      )
      if (cut !== 'parka')
        b.seam(
          [
            [s * 0.098, 0.486, 0.09],
            [s * 0.076, 0.405, 0.133],
            [s * 0.012, 0.271, 0.143],
          ],
          0.018,
          coat,
        )
    }
    if (slim) {
      b.ring(
        [
          [0.111, 0.176, 0.139],
          [0.147, 0.176, 0.138],
        ],
        leather,
        26,
      )
      b.detail(new T.BoxGeometry(0.051, 0.037, 0.012).translate(0, 0.129, 0.141), metal)
    }
  }
  if (cut === 'parka') {
    b.oval(0, 0.438, -0.106, 0.179, 0.126, 0.096, coat)
    b.seam(
      [
        [-0.143, 0.474, 0],
        [-0.145, 0.5, -0.116],
        [0, 0.505, -0.18],
        [0.145, 0.5, -0.116],
        [0.143, 0.474, 0],
      ],
      0.03,
      0xbb9871,
    )
  }
  b.oval(0, 0.534, 0, 0.136, 0.066, 0.124, scarf, 0.09)
  b.oval(-0.007, 0.494, 0.009, 0.148, 0.051, 0.128, scarf, -0.13)
  b.seam(
    [
      [-0.044, 0.497, 0.109],
      [-0.06, 0.428, 0.136],
      [-0.057, 0.34, 0.149],
      [-0.084, 0.227, 0.152],
    ],
    0.034,
    scarf,
  )
  for (let i = -2; i <= 2; i++) {
    const x = -0.084 + i * 0.012
    b.seam(
      [
        [x, 0.23, 0.152],
        [x - 0.007, 0.19 + 0.01 * Math.abs(i), 0.154],
      ],
      0.004,
      scarf,
    )
  }
  if (accessory === 'pack') {
    for (const s of [-1, 1]) {
      b.seam(
        [
          [s * 0.11, 0.15, -0.114],
          [s * 0.164, 0.3, 0.074],
          [s * 0.144, 0.49, 0.088],
          [s * 0.123, 0.499, -0.09],
          [s * 0.1, 0.38, -0.15],
        ],
        0.021,
        leather,
      )
    }
    b.oval(0, 0.234, -0.166, 0.167, 0.203, 0.112, leather)
    b.oval(0, 0.16, -0.232, 0.142, 0.083, 0.075, 0x694331)
    b.seam(
      [
        [-0.115, 0.194, -0.275],
        [0, 0.204, -0.302],
        [0.115, 0.194, -0.275],
      ],
      0.005,
      metal,
    )
  }
  if (accessory === 'bag') {
    b.seam(
      [
        [-0.202, -0.025, 0.108],
        [-0.131, 0.085, puffy ? 0.152 : 0.121],
        [-0.077, 0.17, puffy ? 0.17 : 0.128],
        [0, 0.286, puffy ? 0.181 : 0.141],
        [0.065, 0.383, puffy ? 0.17 : 0.142],
        [0.117, 0.49, 0.063],
        [0.11, 0.498, -0.064],
        [0.067, 0.422, puffy ? -0.169 : -0.138],
        [0, 0.317, puffy ? -0.18 : -0.144],
        [-0.102, 0.138, puffy ? -0.164 : -0.128],
        [-0.195, 0, -0.111],
      ],
      0.012,
      leather,
    )
    b.oval(-0.202, -0.022, -0.017, 0.078, 0.111, 0.143, 0x673521)
    b.oval(-0.274, -0.021, -0.014, 0.014, 0.022, 0.022, metal)
  }
}

export function characterGeometry(index) {
  const [coat, scarf, pants, hair, skin, cut, hat, accessory] = looks[index]
  const b = new Tailor()
  const slim = cut === 'wrap'
  head(b, skin, hair, hat, scarf, slim || index === 5)
  jacket(b, coat, scarf, cut, accessory)
  for (const k of [2, 8]) {
    b.joint = k
    b.ring(
      [
        [-0.47, 0.065, 0.066],
        [-0.416, 0.071, 0.079],
        [-0.337, 0.079, 0.087],
        [-0.169, 0.09, 0.106],
        [-0.038, 0.107, 0.11],
        [0.044, 0.095, 0.095],
      ],
      pants,
      18,
      0.023,
    )
    b.joint++
    b.ring(
      [
        [-0.418, 0.055, 0.059],
        [-0.367, 0.063, 0.065],
        [-0.35, 0.059, 0.063],
        [-0.22, 0.065, 0.079, -0.014],
        [-0.12, 0.074, 0.085, -0.014],
        [-0.064, 0.07, 0.077],
        [0.009, 0.07, 0.074],
        [0.043, 0.046, 0.043],
      ],
      pants,
      18,
      0.035,
    )
    // Boot shafts bend with the shin while the sole can roll independently.
    const cuff = slim ? -0.181 : -0.322
    const offset = slim ? -0.014 : -0.006
    b.ring(
      [
        [-0.412, 0.071, 0.084],
        [cuff - 0.024, 0.079, 0.092, offset],
        [cuff, 0.079, 0.092, offset],
      ],
      leather,
      20,
    )
    b.ring(
      [
        [cuff - 0.025, 0.082, 0.095, offset],
        [cuff, 0.085, 0.098, offset],
        [cuff + 0.001, 0.052, 0.058, offset],
      ],
      slim ? 0x563738 : 0x453638,
      20,
    )
    b.joint++
    b.ring(
      [
        [-0.09, 0, 0, 0.05],
        [-0.089, 0.07, 0.145, 0.055],
        [-0.058, 0.072, 0.144, 0.055],
      ],
      ink,
      20,
    )
    b.ring(
      [
        [-0.059, 0.073, 0.144, 0.055],
        [-0.025, 0.072, 0.141, 0.055],
        [-0.008, 0.069, 0.117, 0.035],
        [0.043, 0.066, 0.083],
        [0.057, 0.063, 0.076],
      ],
      leather,
      20,
      0.016,
    )
    for (let i = 0; i < 3; i++) {
      const y = 0.019 + i * 0.017
      b.seam(
        [
          [-0.039, y, 0.077],
          [0, y + 0.004, 0.094 - i * 0.004],
          [0.039, y, 0.077],
        ],
        0.003,
        0x986b49,
      )
    }
    b.joint++
    b.ring(
      [
        [-0.33, 0.069, 0.069],
        [-0.301, 0.078, 0.079],
        [-0.25, 0.077, 0.076],
        [-0.191, 0.082, 0.084],
        [-0.072, 0.087, 0.089],
        [0.003, 0.084, 0.082],
        [0.043, 0.07, 0.063],
        [0.067, 0.038, 0.036],
        [0.074, 0, 0],
      ],
      coat,
      20,
      0.041,
    )
    b.joint++
    b.ring(
      [
        [-0.294, 0.052, 0.058],
        [-0.257, 0.066, 0.067],
        [-0.21, 0.074, 0.069],
        [-0.1, 0.074, 0.079],
        [-0.033, 0.078, 0.084],
        [0.026, 0.072, 0.072],
        [0.048, 0.049, 0.05],
      ],
      coat,
      18,
      0.041,
    )
    b.ring(
      [
        [-0.296, 0.057, 0.059],
        [-0.268, 0.064, 0.066],
      ],
      cut === 'parka' ? 0x352e2d : coat,
    )
    b.joint++
    b.oval(0, 0.01, 0, 0.038, 0.077, 0.05, leather)
    b.oval(k === 2 ? 0.025 : -0.025, 0.013, 0.034, 0.02, 0.038, 0.023, leather)
  }
  return b.finish()
}

export function winterMaterial(pose, coatHem) {
  return new T.ShaderMaterial({
    uniforms: { pose: { value: pose }, coatHem: { value: coatHem } },
    vertexColors: true,
    vertexShader: `
      attribute float joint;
      uniform mat4 pose[14];
      uniform float coatHem;
      varying vec3 world, n, albedo;
      varying float trouserCover;
      void main(){
        mat4 bone = pose[int(joint)];
        vec4 local = bone * vec4(position, 1.);
        // Hide only the trousers inside the coat, including on a raised knee.
        // Measure in torso space so the cut follows the swaying hem.
        trouserCover = (joint == 2. || joint == 8.)
          ? dot(local.xyz - pose[0][3].xyz, pose[0][1].xyz) - coatHem - .009
          : -1.;
        // Blend the two thigh directions across the coat hem. A little ease
        // around each knee lets the fabric follow the leg during a long step.
        if (joint == 0. && position.y < 0.) {
          float side = smoothstep(-.12, .12, position.x);
          float lean = mix(-pose[2][1].z, -pose[8][1].z, side);
          float hem = -position.y * smoothstep(.0,.12,-position.y);
          local.z += hem * (.88 * lean + .19 * sign(position.z));
        }
        vec4 p = modelMatrix * local;
        n = normalize(mat3(modelMatrix) * mat3(bone) * normal);
        albedo = color;
        world = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 world,n,albedo;
      varying float trouserCover;
      void main(){
        if (trouserCover > 0.) discard;
        vec3 N=normalize(n),V=normalize(cameraPosition-world);
        vec3 L=normalize(vec3(-world.x,4.-world.y,-world.z));
        float tree=max(0.,dot(N,L));
        float bounce=max(0.,dot(N,normalize(vec3(.6,.5,.45))));
        float rim=pow(1.-max(dot(N,V),0.),3.);
        vec3 warm=vec3(1.,.74,.42);
        vec3 light=vec3(.27,.29,.389)+vec3(.45,.41,.39)*bounce+warm*(.83*tree+.14*abs(N.y));
        vec3 lit=albedo*light+rim*(warm*(.11+.52*tree)+.05);
        gl_FragColor=vec4(lit*(.63+.37*smoothstep(.0,.43,world.y)),1.);
      }`,
  })
}
