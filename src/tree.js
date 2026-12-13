import * as T from 'three'
import { vec, polar, tau, random, color, brass, bronze, white, gold, ivory } from './model'

const top = 14.62
const radius = (y) => 0.28 + (top - y) * 0.344
const surface = (a, y, offset = 0) => polar(a, radius(y) + offset, y)
const path = (count, fn) => Array.from({ length: count + 1 }, (_, i) => fn(i / count))
const local = (a, x, y, z) => vec(x, y, z).applyAxisAngle(vec(0, 1, 0), a)

function evergreen(scene, b) {
  const geo = new T.BufferGeometry(),
    vertices = [],
    colors = []
  // Each spray has a central shoot and a fan of side shoots with lit tips.
  for (let i = 0; i < 15500; i++) {
    const a = i * 2.39996323,
      y = 0.28 + (top - 0.28) * (1 - Math.sqrt(random()))
    const base = surface(a, y, -0.23)
    const spread = 0.11 + random() * 0.16
    const length = random() * 0.19 + 0.17
    const tone = 0.48 + random() * 0.95
    const tipColor = color([0x23402b, 0x384120, 0x1b3624, 0x263929, 0x5a502b][i % 5], tone)
    const stemColor = color(0x0a1c15, tone)
    for (let j = -2; j <= 2; j++) {
      const s = j * 0.46
      const tip = local(
        a,
        spread * s,
        y + length * (0.6 - Math.abs(s) * 0.62) + random() * 0.06,
        radius(y) + random() * 0.09,
      )
      const side = local(a, 0.037 + random() * 0.04, 0.006, -0.053)
      const mid = base.clone().lerp(tip, 0.56)
      vertices.push(...base, ...mid.clone().sub(side), ...tip, ...base, ...tip, ...mid.add(side))
      for (const k of [0, 0.5, 1, 0, 1, 0.4]) colors.push(...stemColor.clone().lerp(tipColor, k))
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
  scene.add(
    new T.Mesh(
      new T.CylinderGeometry(0.14, 5.07, top, 90).translate(0, top / 2, 0),
      new T.MeshBasicMaterial({ color: 0x0d1913 }),
    ),
  )

  const palette = [color(0xffae26, 1.55), color(0xffcd5c, 1.65), color(0xffeb99, 1.8), color(0xffab29, 1.5)]
  for (let i = 0; i < 66500; i++) {
    const y = 0.28 + (top - 0.3) * (1 - Math.sqrt(random())),
      a = tau * random()
    const intensity = 0.46 + random() * 0.57 + 0.17 * Math.cos(y * 4.1 - a * 1.2)
    b.point(
      surface(a, y, 0.045 + random() * 0.092),
      0.028 + random() ** 2 * 0.055,
      palette[i % 4].clone().multiplyScalar(intensity),
    )
  }
  const baubles = [0xc7151c, 0x961120, 0xfcbd31, 0xcc8512, 0x861018, 0xefcb8e, 0xeb3425].map((v) =>
    color(v),
  )
  const placed = []
  for (let i = 0; i < 1550; i++) {
    const y = 0.36 + (top - 0.52) * (1 - Math.sqrt(random())),
      a = tau * random()
    const r = 0.036 + 0.099 * random() ** 2
    const p = surface(a, y, 0.105)
    if (placed.some(([q, size]) => p.distanceToSquared(q) < (size + r + 0.06) ** 2)) continue
    placed.push([p, r])
    b.ball(p, r, baubles[i % baubles.length])
    if (r > 0.091) b.ball(p.clone().add(vec(0, r, 0)), 0.022, brass)
  }
  for (let i = 0; i < 95; i++) {
    const y = 1 + (top - 1.4) * random()
    b.ball(surface(i * 2.4, y, 0.16), 0.047 + random() * 0.062, white, false)
  }
}

function ribbons(b) {
  const pearl = color(0xffe4bb)
  function helix(y0, y1, angle, turn, kind) {
    const sample = (t) => surface(angle + tau * turn * t, y0 + (y1 - y0) * t, kind === 1 ? 0.245 : 0.186)
    const curve = path(220, sample)
    if (kind === 0) {
      b.tube(curve, 0.044, brass, true)
      b.tube(
        curve.map((p, i) => p.clone().add(polar(angle + (tau * turn * i) / 220, 0.031, 0.015))),
        0.027,
        white,
        false,
      )
    } else {
      b.tube(curve, 0.019, brass, true)
      const length = curve.reduce((s, p, i) => (i ? s + p.distanceTo(curve[i - 1]) : s), 0)
      let t = 0
      while (t < 1) {
        const r = kind === 1 ? 0.085 + 0.038 * (1 - t) : 0.035
        b.ball(sample(t), r, kind === 1 ? pearl : gold)
        t += (r * 2 + 0.009) / (sample(t).distanceTo(sample(t + 0.001)) * 1000 || length)
      }
    }
  }
  // Two winding directions make the crossing ribbons on the front.
  for (const [y, a, turn, dy] of [
    [0.45, -2.4, 1.62, 13.7],
    [1.2, 5.44, -1.45, 11.15],
    [2.65, -4.38, 1.65, 11.9],
  ]) {
    helix(y, y + dy, a, turn, 0)
    helix(y + 0.47, y + dy + 0.22, a, turn, 1)
    helix(y - 0.12, y + dy - 0.13, a, turn, 2)
  }
  helix(4.8, 14.47, 0.85, -1.46, 0)
  helix(10.71, 14.36, -2.8, 1.12, 0)
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 18 + (i >= 18 ? 0.12 : 0),
      y = i < 18 ? 6.36 + 0.68 * Math.sin(a) : 4.15 + 0.68 * Math.sin(a + 1),
      r = 0.12 + random() * 0.159
    const p = surface(a, y, 0.17)
    b.ball(p, r * 0.82, i % 3 === 0 ? color(0xbc1620) : brass)
    for (const k of [1, 1.18]) {
      b.tube(
        path(32, (t) => p.clone().add(local(a, Math.sin(t * tau) * r * k, Math.cos(t * tau) * r * k, 0))),
        0.016,
        k === 1 ? white : gold,
        k !== 1,
      )
    }
  }
}

function glint(b, a, y, r) {
  const p = surface(a, y, 0.39)
  b.ball(p, 0.078, ivory, false)
  for (let j = 0; j < 8; j++) {
    const t = (j * Math.PI) / 4,
      len = j % 2 ? r * 0.72 : r
    const point = local(a * 0.45, len * Math.sin(t), len * Math.cos(t), 0.02).add(p)
    b.tube([p, point], 0.02, white)
    for (let k = 1; k < 12; k++) b.point(p.clone().lerp(point, k / 12), 0.055, ivory)
  }
}
function crown(b) {
  for (const y of [14.38, 14.94, 15.48]) {
    const r = y > 15 ? 0.4 : 0.72
    b.tube(
      path(64, (t) => polar(t * tau, r, y)),
      0.024,
      y > 15 ? gold : white,
    )
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    for (const [y, r, h] of [
      [14.38, 0.72, 0.97],
      [15.13, 0.4, 0.78],
    ]) {
      const arch = path(20, (t) =>
        polar(a + (t * tau) / 6, r, y + 0.45 + (h - 0.45) * Math.sin(t * Math.PI)),
      )
      b.tube([polar(a, r, y), ...arch], 0.014, i % 2 ? ivory : brass)
      b.ball(arch[10], 0.046, white, false)
    }
  }
  b.tube([vec(0, 14, 0), vec(0, 16.66, 0)], 0.042, brass, true)
  const center = vec(0, 16.72, 0)
  const shape = []
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16,
      r = i % 2 ? 0.37 : i % 4 ? 0.88 : 1.16
    shape.push(vec(Math.sin(a) * r, Math.cos(a) * r, 0).add(center))
  }
  for (const z of [-0.4, 0.4]) {
    const apex = center.clone().add(vec(0, 0, z))
    for (let i = 0; i < 16; i++) {
      const p = shape[i],
        q = shape[(i + 1) % 16]
      const g = new T.BufferGeometry().setFromPoints([apex, p, q])
      g.computeVertexNormals()
      b.add(g, i % 2 ? color(0xff9915, 1.12) : color(0xffb728, 0.79))
      b.tube([p, q], 0.014, ivory)
      if (i % 2 === 0) b.tube([apex, p], 0.012, white)
      for (let j = 0; j < 26; j++) {
        b.point(p.clone().lerp(q, random()).lerp(apex, random()), 0.046, ivory)
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const y of [-0.58, 0, 0.58]) {
      const p = vec(0, 16.72 + y, s * (y ? 0.56 : 1.06))
      for (const x of [-0.16, 0.16]) {
        b.tube([center.clone().add(vec(x, 0, 0)), p], 0.023, ivory)
        b.tube([center.clone().add(vec(0, x, 0)), p], 0.018, gold)
      }
    }
  }
  b.ball(center, 0.22, ivory, false)
}

// Bent tube lettering that follows the conical surface.
function sign(b, angle) {
  const glyphs = {
    M: [
      [
        [0, 0],
        [0, 1],
        [0.5, 0.32],
        [1, 1],
        [1, 0],
      ],
    ],
    E: [
      [
        [1, 1],
        [0, 1],
        [0, 0],
        [1, 0],
      ],
      [
        [0, 0.54],
        [0.85, 0.54],
      ],
    ],
    R: [
      [
        [0, 0],
        [0, 1],
        [0.67, 1],
        [0.94, 0.88],
        [1, 0.72],
        [0.92, 0.58],
        [0.66, 0.46],
        [0, 0.46],
      ],
      [
        [0.5, 0.46],
        [1, 0],
      ],
    ],
    Y: [
      [
        [0, 1],
        [0.5, 0.48],
        [1, 1],
      ],
      [
        [0.5, 0.48],
        [0.5, 0],
      ],
    ],
    X: [
      [
        [0, 0],
        [1, 1],
      ],
      [
        [1, 0],
        [0, 1],
      ],
    ],
    A: [
      [
        [0, 0],
        [0.5, 1],
        [1, 0],
      ],
      [
        [0.2, 0.38],
        [0.8, 0.38],
      ],
    ],
    S: [
      [
        [0.99, 0.87],
        [0.78, 1],
        [0.22, 1],
        [0.02, 0.84],
        [0.02, 0.66],
        [0.22, 0.54],
        [0.8, 0.46],
        [0.98, 0.33],
        [0.98, 0.15],
        [0.8, 0],
        [0.2, 0],
        [0, 0.13],
      ],
    ],
  }
  for (const [word, base, spacing] of [
    ['MERRY', 10.23, 0.565],
    ['XMAS', 9.22, 0.745],
  ]) {
    Array.from(word).forEach((letter, i) => {
      for (const stroke of glyphs[letter]) {
        const pts = stroke.map(([x, y]) => {
          const u = (i - (word.length - 1) / 2 + (x - 0.5) * 0.78) * spacing
          const h = base + y * (spacing + 0.1) + 0.018 * u * u
          return surface(angle + u / (radius(h) + 0.98), h, 0.53)
        })
        for (let k = 1; k < pts.length; k++) b.tube([pts[k - 1], pts[k]], 0.035, white)
        for (const p of pts) b.ball(p, 0.035, white, false)
      }
    })
  }
}

function plinth(b) {
  for (const [r, y, h, c, m] of [
    [5.93, 0.12, 0.24, bronze, true],
    [5.95, 0.155, 0.062, ivory, false],
    [5.74, 0.265, 0.075, brass, true],
    [5.76, 0.301, 0.03, white, false],
    [5.68, 0.318, 0.012, color(0x513522), false],
  ]) {
    b.add(new T.CylinderGeometry(r, r, h, 160).translate(0, y, 0), c, m)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    const arc = (r, h, d, t) => local(a, r * Math.sin(t), h + r * Math.cos(t), d)
    const arch = (r, h, z, w, c, m = false) => {
      const pts = [
        local(a, -r, 0.3, z),
        ...path(48, (t) => arc(r, h, z, t * Math.PI - Math.PI / 2)),
        local(a, r, 0.3, z),
      ]
      // Keep the straight sides vertical, even on tall narrow spires.
      const sides = path(18, (t) => local(a, -r, 0.3 + (h - 0.3) * t, z))
      const other = path(18, (t) => local(a, r, h + (0.3 - h) * t, z))
      b.tube([...sides, ...pts.slice(2, -2), ...other], w, c, m, 10)
    }
    const H = i % 2 ? 1.42 : 2.43,
      R = i % 2 ? 1.36 : 1.61
    const z = 5.24
    arch(R, H, z, 0.207, brass, true)
    for (const side of [-1, 1]) {
      arch(R + side * 0.165, H, z + 0.136, 0.027, white)
      arch(R + side * 0.205, H, z + 0.071, 0.019, gold)
    }
    for (let j = 0; j <= 88; j++) {
      const t = (j / 88 - 0.5) * Math.PI
      b.tube([arc(R - 0.113, H, z + 0.185, t), arc(R + 0.113, H, z + 0.185, t)], 0.012, gold, true, 5)
      b.point(arc(R, H, z + 0.22, t), 0.052, ivory)
    }
    const pillar = (offset, h, w, depth, main) => {
      const p = local(a, offset, 0, 0)
      const rim = (r, d, s, c, m) => {
        const pts = path(16, (t) => local(a, offset - r, 0.31 + (h - 0.31) * t, depth + d))
        for (let j = 1; j < 24; j++) pts.push(arc(r, h, depth + d, (j / 24 - 0.5) * Math.PI).add(p))
        pts.push(...path(16, (t) => local(a, offset + r, h + (0.31 - h) * t, depth + d)))
        b.tube(pts, s, c, m, 8, pts.length * 3)
      }
      b.box(
        local(a, offset, (h + 0.29) / 2, depth),
        w * 2,
        h - 0.29,
        0.155,
        main ? color(0x364b39) : bronze,
        a,
      )
      b.add(
        new T.CylinderGeometry(w, w, 0.149, 28)
          .rotateX(Math.PI / 2)
          .rotateY(a)
          .translate(...local(a, offset, h, depth)),
        main ? color(0x364b39) : bronze,
      )
      rim(w, 0, 0.071, brass, true)
      rim(w, 0.064, 0.024, white)
      rim(w * 0.73, 0.105, 0.02, main ? color(0xeaffe5, 1.4) : ivory)
      rim(w * 0.39, 0.106, 0.013, main ? color(0xc2fad0, 1.15) : ivory, false)
      for (let k = 0; k < 3; k++) {
        b.tube(
          [
            local(a, offset - w * (0.95 - k * 0.22), 0.83 - k * 0.117, depth + 0.13),
            local(a, offset + w * (0.95 - k * 0.22), 0.83 - k * 0.117, depth + 0.13),
          ],
          0.017,
          ivory,
        )
      }
      for (const s of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          b.tube(
            path(12, (t) =>
              local(
                a,
                offset + s * (w * (0.98 - j * 0.22) + t * t * 0.23),
                0.83 - j * 0.117 - (0.53 - j * 0.117) * t,
                depth + 0.13,
              ),
            ),
            0.019,
            ivory,
          )
      }
    }
    pillar(0, i % 2 ? 3.66 : 4.49, 0.29, 5.64, i % 2 === 0)
    for (const s of [-1, 1]) pillar(s * (R + 0.32), H - 0.24, 0.126, 5.22, false)
  }
}
export function buildTree(scene, b) {
  evergreen(scene, b)
  ribbons(b)
  for (const g of [
    [0.14, 7.2, 0.65],
    [-1.28, 9.55, 0.72],
    [1.19, 10.5, 0.69],
    [0.99, 6.21, 0.61],
    [0.58, 4.78, 0.6],
    [-1.01, 8.96, 0.54],
    [1.31, 11.76, 0.61],
    [-1.04, 5.87, 0.47],
    [2.4, 8, 0.7],
    [-2.7, 6, 0.72],
    [-2.1, 12, 0.44],
  ])
    glint(b, ...g)
  crown(b)
  sign(b, 0)
  sign(b, Math.PI)
  plinth(b)
}
