import { Vector3 as V, Quaternion as Q } from 'three'
// All coordinates are in shell space. The wheel is read-only. The solver is downstream of wind and the animation mixer.
export function driverArms(b, skeleton, wheel, touring) {
  const v = (...a) => new V(...a),
    q = () => new Q()
  const hub = v(-0.41, 1.065, -0.075),
    wheelAxis = v(0, Math.sin(0.34), Math.cos(0.34))
  const radial = v(Math.cos(0.475), Math.sin(0.475) * Math.cos(0.34), -Math.sin(0.475) * Math.sin(0.34))
  const tangent = v().crossVectors(wheelAxis, radial)
  const gripPoint = hub
    .clone()
    .addScaledVector(radial, 0.204)
    .addScaledVector(wheelAxis, 0.02)
    .addScaledVector(tangent, 0.003)
  const wheelQ = q(),
    inv = q(),
    shim = q()
  const shoulderPos = v(),
    elbow = v(),
    wrist = v(),
    offset = v(),
    axis = v(),
    pole = v(),
    direction = v()
  const desired = q(),
    armQ = q(),
    foreQ = q(),
    roll = q(),
    bend = q(),
    twist = q(),
    contact = v(),
    neutral = v(),
    line = v(),
    hand = v(),
    scratch = v(),
    clavQ = q(),
    clavicle = v(),
    chestP = v(),
    chestQ = q(),
    cuff = v()
  const rib = b.D_chest
  const getRest = (n) =>
    v().setFromMatrixPosition(skeleton.boneInverses[skeleton.bones.indexOf(n)].clone().invert())
  const parts = ['R', 'L'].map((label, i) => {
    const nodes = ['clav', 'arm', 'fore', 'hand'].map((k) => b['D_' + k + '_' + label])
    const [clav, upperArm, fore, palm] = nodes,
      [sternum, s, e, w] = nodes.map(getRest)
    const a = s.distanceTo(e),
      f = w.distanceTo(e),
      neck = sternum.clone().sub(getRest(rib))
    const upper = e.clone().sub(s).normalize(),
      lower = w.clone().sub(e).normalize(),
      offset = s.clone().sub(sternum)
    const mid = !i ? getRest(b.D_twist_R).sub(w) : null,
      reach = gripPoint.distanceTo(w)
    return {
      clav,
      upperArm,
      fore,
      palm,
      w,
      upperLength: a,
      lowerLength: f,
      neck,
      upper,
      lower,
      offset,
      mid,
      reach,
    }
  })
  const [right, left] = parts,
    twistBone = b.D_twist_R
  // Elbow and wrist rests follow each door, independent of body roll.
  const anchor = touring ? v(-0.795, 1.0175, 0.36) : v(-0.881, 1.0561, 0.418)
  const wristRest = touring ? v(-0.744, 0.996, 0.107) : v(-0.814, 1.009, 0.158)
  const along = v().subVectors(wristRest, anchor).normalize()
  const resting = q().setFromUnitVectors(left.lower, along)
  const dy = v(0, 1, 0),
    dz = v(0, 0, 1)
  const restHand = q()
    .setFromAxisAngle(dy, touring ? -0.29 : -0.28)
    .multiply(resting)
  function attach(o, bone, loc, rot) {
    inv.copy(o).invert()
    bone.position.copy(loc).applyQuaternion(inv)
    bone.quaternion.copy(inv).multiply(rot)
  }
  function shoulder(o, forward, lift, out) {
    clavicle.copy(o.neck).applyQuaternion(chestQ).add(chestP)
    clavQ.setFromAxisAngle(dy, forward).multiply(shim.setFromAxisAngle(dz, lift))
    o.clav.position.copy(o.neck)
    o.clav.quaternion.copy(clavQ)
    clavQ.premultiply(chestQ)
    o.upperArm.position.copy(o.offset)
    o.upperArm.position.x += out
    shoulderPos.copy(o.upperArm.position).applyQuaternion(clavQ).add(clavicle)
  }
  function aimArm(o) {
    armQ.setFromUnitVectors(o.upper, axis.subVectors(elbow, shoulderPos).normalize())
    o.upperArm.quaternion.copy(clavQ).invert().multiply(armQ)
    direction.subVectors(wrist, elbow).normalize()
    if (o === right) foreQ.setFromUnitVectors(o.lower, direction)
  }
  // Intersect the two arm-length spheres, choosing the elbow side with the pole.
  function solveElbow() {
    axis.subVectors(wrist, shoulderPos)
    const len = axis.length()
    const u = (right.upperLength ** 2 - right.lowerLength ** 2 + len * len) / (2 * len)
    axis.divideScalar(len)
    scratch.copy(pole).addScaledVector(axis, -axis.dot(pole)).normalize()
    elbow
      .copy(shoulderPos)
      .addScaledVector(axis, u)
      .addScaledVector(scratch, Math.sqrt(Math.max(0, right.upperLength ** 2 - u * u)))
  }
  return function solve(steer) {
    const t = Math.abs(steer),
      up = Math.max(-steer, 0),
      down = Math.max(steer, 0)
    chestQ.identity()
    chestP.set(0, 0, 0)
    for (let parent = rib; parent?.isBone; parent = parent.parent) {
      chestP.applyQuaternion(parent.quaternion).add(parent.position)
      chestQ.premultiply(parent.quaternion)
    }
    shoulder(left, touring ? -0.12 : -0.02, touring ? 0.08 : 0.02, 0)
    elbow.copy(anchor)
    wrist.copy(wristRest)
    aimArm(left)
    foreQ.copy(resting)
    attach(armQ, left.fore, offset.subVectors(elbow, shoulderPos), foreQ)
    attach(foreQ, left.palm, offset.subVectors(wrist, elbow), restHand)
    shoulder(right, 0.054 + 0.2 * up * up - 0.053 * down, 0.036 + 0.122 * up * up - 0.083 * down, 0.006 * t * t)
    wheelQ.copy(wheel.quaternion)
    contact.copy(gripPoint).sub(hub).applyQuaternion(wheelQ).add(hub)
    neutral.copy(right.w).sub(hub).applyQuaternion(wheelQ).add(hub)
    line.subVectors(neutral, contact).normalize()
    wrist.copy(neutral)
    pole.set(0.075 + 0.064 * down - 0.18 * up, -0.19 + 0.16 * up - 0.04 * down, -0.248 - 0.068 * up)
    // Keep distal contact fixed. Fit the heel of the hand to the line of the forearm.
    for (let i = 0; i < 4; i++) {
      solveElbow()
      hand.subVectors(elbow, contact).normalize()
      const theta = line.angleTo(hand)
      bend.setFromUnitVectors(line, hand)
      shim.identity().slerp(bend, theta > 0.0001 ? Math.min(0.69, 0.57 / theta) : 0)
      wrist.copy(line).applyQuaternion(shim).multiplyScalar(right.reach).add(contact)
    }
    solveElbow()
    aimArm(right)
    // Extract only the axial component of the steering twist, sharing it between sleeve and cuff.
    desired.copy(shim).multiply(wheelQ)
    roll.copy(desired).multiply(inv.copy(foreQ).invert())
    axis.copy(direction).multiplyScalar(roll.x * direction.x + roll.y * direction.y + roll.z * direction.z)
    roll.set(axis.x, axis.y, axis.z, roll.w).normalize()
    twist.identity().slerp(roll, 0.86).multiply(foreQ)
    foreQ.premultiply(inv.identity().slerp(roll, 0.32))
    attach(armQ, right.fore, offset.subVectors(elbow, shoulderPos), foreQ)
    cuff.copy(right.mid).applyQuaternion(twist).add(wrist)
    attach(foreQ, twistBone, offset.subVectors(cuff, elbow), twist)
    attach(foreQ, right.palm, offset.subVectors(neutral, elbow), wheelQ)
  }
}
