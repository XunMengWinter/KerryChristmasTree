import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { buildCrowd } from '../src/crowd.js'

function setup() {
  const scene = new Scene()
  const update = buildCrowd(scene)
  const people = scene.children.filter((m) => m.material.uniforms.pose)
  update(0)
  return { people, update }
}

const pose = (m) => m.material.uniforms.pose.value

test('三分钟的行走路线保持间距，脚底落地，情侣牵手', () => {
  const { people, update } = setup()
  assert.equal(people.length, 25)
  assert.equal(new Set(people.map((m) => m.geometry)).size, 12)
  const couples = people.filter((m) => m.userData.partnerSide === 1)
  assert.equal(couples.length, 4)
  const a = new Vector3(),
    b = new Vector3()
  for (let sample = 0; sample <= 1800; sample++) {
    update(sample / 10)
    for (const [i, m] of people.entries()) {
      const distance = m.position.length()
      assert.ok(distance > 6.35, '行人离拱门太近')
      const cameraRadius = 15.84 / (1 + ((15.84 * Math.abs(m.position.x)) / distance / 15.08) ** 8) ** 0.125
      assert.ok(cameraRadius - distance > 0.48, '人物过于靠近环绕镜头')
      for (let j = 0; j < i; j++) assert.ok(m.position.distanceTo(people[j].position) > 0.65, '行人过近')
      const bones = pose(m)
      let grounded = false
      for (const boot of [4, 10]) {
        const toe = a.set(0, -0.089, 0.2).applyMatrix4(bones[boot]).y
        const heel = b.set(0, -0.089, -0.09).applyMatrix4(bones[boot]).y
        assert.ok(Math.min(toe, heel) >= 0, '鞋底穿过地面')
        if (Math.max(toe, heel) < 0.003) grounded = true
      }
      assert.ok(grounded, '步行过程中应有一只脚支撑')
    }
    for (const left of couples) {
      const right = people[people.indexOf(left) + 1]
      assert.equal(right.userData.partnerSide, -1)
      a.setFromMatrixPosition(pose(left)[13]).applyMatrix4(left.matrix)
      b.setFromMatrixPosition(pose(right)[7]).applyMatrix4(right.matrix)
      assert.ok(a.distanceTo(b) < 0.005, '两人手部偏离')
    }
  }
})

test('行走位置和姿态仅由经过时间决定，停止计时后保持原姿态', () => {
  const { people, update } = setup()
  const sample = () => people.flatMap((m) => [...m.position, ...pose(m).flatMap((mat) => mat.elements)])
  const initial = sample()
  update(1.5)
  const walking = sample()
  assert.notDeepEqual(initial, walking)
  update(1.5)
  assert.deepEqual(sample(), walking)
  update(0)
  assert.deepEqual(sample(), initial)
})

test('每套冬装的裤腿遮挡线跟随衣摆高度', () => {
  const { people } = setup()
  const heights = new Set()
  for (const { geometry, material } of people) {
    const { position, joint } = geometry.attributes
    let hem = Infinity
    for (let i = 0; i < joint.count; i++) {
      // The hem cap lies on the torso axis. Bags can hang lower off-axis.
      if (joint.getX(i) === 0 && position.getX(i) === 0 && position.getZ(i) === 0) {
        hem = Math.min(hem, position.getY(i))
      }
    }
    const cut = material.uniforms.coatHem.value
    assert.ok(Math.abs(cut - hem) < 1e-6)
    heights.add(cut)
  }
  assert.equal(heights.size, 3)
})
