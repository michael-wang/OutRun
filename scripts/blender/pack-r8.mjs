// Swap only the hand islands in the approved R7 skinned jacket. Layout, bind pose
// and offsets below refer to that exact file. Verify its identity before indexing.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import * as T from 'three'
import digests from '../../content/homeward-d12/sha256.json' with { type: 'json' }

const sha = (b) => createHash('sha256').update(b).digest('hex')
const source = 'r7-jacket.glb'
const file = (n) => 'test-results/r8-rebuild/' + n
const base = fs.readFileSync('content/homeward-d12/' + source)
assert.equal(sha(base), 'fdfc6e286e6f4ee311ff117db9f6ddec567e33d4932948c13962400af3e9b5e7')
assert.equal(sha(base), digests[source])
const end = 20 + base.readUInt32LE(12),
  g = JSON.parse(base.toString('utf8', 20, end)),
  bin = base.subarray(end + 8)
const views = g.bufferViews.map((v) => bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)),
  a = g.accessors
const types = { 5126: Float32Array, 5123: Uint16Array, 5121: Uint8Array }
// Fit the shirt cuff to the fuller forearm without altering the tailored shoulder.
const fields = [0, 1, 2, 3, 4, 13],
  n = 8600
const arr = (i) => {
  const v = views[a[i].bufferView]
  return new types[a[i].componentType](v.buffer.slice(v.byteOffset, v.byteOffset + v.length))
}
const names = g.skins[0].joints.map((j) => g.nodes[j].name)
const arrays = fields.map((i) => arr(i)),
  result = fields.map(() => []),
  indices = [],
  sourceIx = arr(5)
const skip = (i) => (i >= 2897 && i < 4433) || (i >= 5495 && i < 6988)
const next = []
for (const [lo, hi, wrist, elbow] of [
  [4433, 4908, [-0.218, 1.169, 0.001], [-0.159, 0.9045, 0.291]],
  [4908, 5495, [-0.7985, 1.0116, 0.165], [-0.8994, 1.0537, 0.414]],
]) {
  const origin = new T.Vector3(...wrist),
    shaft = origin
      .clone()
      .sub(new T.Vector3(...elbow))
      .normalize()
  for (let i = lo; i < hi; i++) {
    const u = new T.Vector3().fromArray(arrays[0], 3 * i).sub(origin),
      z = u.dot(shaft)
    const reduce = 0.065 * T.MathUtils.smoothstep(z, -0.17, -0.043)
    if (!reduce) continue
    const span = u.clone().addScaledVector(shaft, -z)
    u.addScaledVector(span, -reduce)
      .addScaledVector(shaft, reduce * 0.078)
      .add(origin)
      .toArray(arrays[0], 3 * i)
  }
}
for (let k = 0; k < n; k++)
  if (!skip(k)) {
    next[k] = result[0].length / 3
    for (const [j, source] of arrays.entries()) {
      let c = source.length / n
      result[j].push(...source.subarray(k * c, k * c + c))
    }
  }
for (let i = 0; i < sourceIx.length; i += 3) {
  let tri = [sourceIx[i], sourceIx[i + 1], sourceIx[i + 2]].map((k) => next[k])
  if (tri[0] == null) {
    assert(tri.every((t) => t == null))
    continue
  }
  assert(tri.every((t) => t != null))
  indices.push(...tri)
}
const hands = JSON.parse(fs.readFileSync(file('hands.json'), 'utf8')),
  stats = {}
const from = (a) => new T.Vector3(...a)
for (const [side, hand] of Object.entries(hands)) {
  const right = side === 'R',
    palmBone = names.indexOf('D_hand_' + side),
    wristBone = names.indexOf(right ? 'D_twist_R' : 'D_fore_L'),
    wrist = from(hand.wrist),
    elbow = right ? from([-159, 904.5, 291]) : from([-899.4, 1053.7, 414]),
    shaft = wrist.clone().sub(elbow).normalize()
  const start = result[0].length / 3
  let tag = 0
  for (const { v, tri } of [hand.mesh, ...hand.nails]) {
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3))
    mesh.setIndex(tri.flat())
    mesh.computeVertexNormals()
    const ofs = result[0].length / 3
    for (const t of tri) indices.push(...t.map((k) => k + ofs))
    for (const [j, point] of v.entries()) {
      const d = from(point).sub(wrist).dot(shaft)
      const local = from(point).sub(wrist)
      const advance = -local.y * Math.sin(0.34) - local.z * Math.cos(0.34)
      // Keep the fingers on the rim and the underside of the wrist under the watch.
      const hold = Math.round(
        (right ? T.MathUtils.smoothstep(advance, -12, 73) : T.MathUtils.smoothstep(d, -10, 30)) * 255,
      )
      const col = tag ? [0.84, 0.416, 0.256] : [0.805, 0.344, 0.173]
      const ao = tag
        ? 96
        : Math.min(242, Math.round(117 + 40 * (1 - T.MathUtils.smoothstep(d, -32, 26)) + 140 * hand.ao[j]))
      result[0].push(...point.map((x) => x / 1e3))
      result[1].push(...mesh.attributes.normal.array.subarray(j * 3, j * 3 + 3))
      result[2].push(...col.map((x) => Math.round(x * 65535 * (tag ? 1 : 1 - 0.34 * hand.ao[j]))), 65535)
      // Clear unused joint indices after rounding the weights to bytes.
      result[3].push(hold ? palmBone : 0, hold < 255 ? wristBone : 0, 0, 0)
      result[4].push(hold, 255 - hold, 0, 0)
      result[5].push(3, ao, tag ? 114 : 161, tag ? 100 : Math.min(220, Math.round(100 + 142 * hand.ao[j])))
    }
    tag++
  }
  stats[side] = { start, end: result[0].length / 3, skin: hand.mesh.v.length }
}
assert(!result[3].includes(-1))
for (const [i, values] of [...fields.map((id, j) => [id, result[j]]), [5, indices]]) {
  const buf = new types[a[i].componentType](values)
  a[i].count = values.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[a[i].type]
  if (a[i].min || a[i].max) {
    const w = values.length / a[i].count
    for (let k = 0; k < w; k++) {
      const xs = values.filter((_, j) => j % w === k)
      if (a[i].min) a[i].min[k] = Math.min(...xs)
      if (a[i].max) a[i].max[k] = Math.max(...xs)
    }
  }
  views[a[i].bufferView] = Buffer.from(buf.buffer)
}
let offset = 0
const pad = (b, v = 0) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, v)])
const data = Buffer.concat(
  views.map((b, i) => {
    Object.assign(g.bufferViews[i], { byteOffset: offset, byteLength: b.length })
    let out = pad(b)
    offset += out.length
    return out
  }),
)
g.buffers[0].byteLength = data.length
const coat = g.nodes.find((o) => o.name === 'Pair')
coat.extras = { ...coat.extras, grip: 'R8' }
const body = pad(Buffer.from(JSON.stringify(g)), 32)
const chunk = (n, k) => {
  let b = Buffer.alloc(8)
  b.writeUInt32LE(n, 0)
  b.writeUInt32LE(k, 4)
  return b
}
const out = Buffer.concat([
  base.subarray(0, 12),
  chunk(body.length, 0x4e4f534a),
  body,
  chunk(data.length, 0x004e4942),
  data,
])
out.writeUInt32LE(out.length, 8)
fs.writeFileSync(file('r8-grip.glb'), out)
const info = { ...stats, sha256: sha(out), bytes: out.length, vertices: a[0].count, triangles: a[5].count / 3 }
fs.writeFileSync(file('grip.json'), JSON.stringify(info, null, 2))
console.log(info)
