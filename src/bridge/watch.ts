import { Group, ShaderMaterial } from 'three'
import { Shell, type Point, dark, joint, edge, steel, ice, diode, gold } from './fabrication'

function seat(b: Shell) {
  b.profile(
    [0, 0, 0],
    [
      [0.01, 0.42, 0.38],
      [0.05, 0.42, 0.38],
      [0.08, 0.33, 0.31],
      [0.1, 0.21, 0.2],
    ],
    dark,
  )
  b.tube([0, 0.1, 0], [0, 0.45, 0], 0.107, steel)
  b.plate(0, 0.45, 0, 0.55, 0.12, 0.49, dark, 0.035)
  b.at([0, 0.76, 0.22], [0.13, 0, 0], () => {
    b.plate(0, 0, 0, 0.54, 0.59, 0.119, joint, 0.092)
    b.plate(0, -0.05, 0.058, 0.499, 0.427, 0.058, steel, 0.055)
    b.plate(0, -0.044, 0.086, 0.433, 0.258, 0.036, dark, 0.047)
    b.plate(0, 0.068, 0.108, 0.269, 0.007, 0.005, diode, 0, 1.4)
    for (let j = 0; j < 6; j++) b.plate(0, 0.03 - j * 0.025, 0.105, 0.298, 0.01, 0.01, joint)
    for (const sign of [-1, 1]) {
      b.plate(sign * 0.23, -0.007, 0.067, 0.04, 0.455, 0.045, joint, 0.013)
      b.plate(sign * 0.207, 0.095, 0.085, 0.017, 0.102, 0.012, edge)
      b.plate(sign * 0.235, -0.015, 0.091, 0.017, 0.112, 0.01, steel)
    }
  })
  for (const sign of [-1, 1]) {
    b.plate(sign * 0.268, 0.62, 0.025, 0.042, 0.29, 0.065, steel, 0.012)
    b.plate(sign * 0.27, 0.733, -0.016, 0.073, 0.069, 0.38, dark, 0.018)
  }
}

const suit = 0x23365a
function helmet(b: Shell) {
  b.profile(
    [0, 0, 0],
    [
      [0, 0.08, 0.12, 0.001],
      [0.045, 0.113, 0.146],
      [0.15, 0.124, 0.143],
      [0.205, 0.104, 0.109, 0.009],
      [0.241, 0.058, 0.062, 0.021],
      [0.248, 0.029, 0.038, 0.022],
    ],
    dark,
    18,
  )
  b.profile(
    [0, 0.125, 0],
    [
      [0, 0.124, 0.14, 0.009],
      [0.063, 0.115, 0.12, 0.004],
      [0.105, 0.079, 0.085, 0.009],
      [0.128, 0.033, 0.038, 0.014],
    ],
    steel,
    18,
  )
  b.plate(0, 0.129, 0.139, 0.142, 0.065, 0.019, joint, 0.017)
  b.plate(0, 0.127, 0.152, 0.088, 0.012, 0.005, ice, 0, 1.95)
  for (const side of [-1, 1]) {
    b.plate(side * 0.113, 0.093, 0, 0.043, 0.133, 0.075, steel, 0.013)
    b.tube([side * 0.119, 0.102, 0], [side * 0.145, 0.102, 0], 0.058, joint)
    b.tube([side * 0.145, 0.102, 0], [side * 0.149, 0.102, 0], 0.039, diode, 12, 1.4)
    b.tube([side * 0.149, 0.102, 0], [side * 0.157, 0.102, 0], 0.031, steel)
  }
  b.tube([-0.14, 0.088, 0], [-0.113, 0.005, -0.141], 0.006, edge)
  b.tube([-0.113, 0.005, -0.141], [-0.064, 0.003, -0.16], 0.011, joint)
  b.tube([0.13, 0.074, 0.01], [0.133, 0.299, 0.056], 0.005, dark)
}

function arm(b: Shell, sign: number) {
  const shoulder: Point = [sign * 0.191, 0.47, 0],
    elbow: Point = [sign * 0.289, 0.186, -0.096]
  b.tube(shoulder, elbow, 0.083, suit, 12, 0, 0.068)
  b.tube([sign * 0.202, 0.458, 0], [sign * 0.233, 0.37, -0.025], 0.096, steel, 12, 0, 0.093)
  b.tube([sign * 0.229, 0.39, -0.016], [sign * 0.234, 0.371, -0.023], 0.094, gold, 12, 0.38)
  const wrist: Point = [sign * 0.231, 0.264, -0.386]
  b.tube(elbow, wrist, 0.079, dark, 12, 0, 0.054)
  b.tube([sign * 0.25, 0.243, -0.292], wrist, 0.066, steel, 12, 0, 0.059)
  b.tube(wrist, [sign * 0.21, 0.245, -0.497], 0.055, joint, 10, 0, 0.036)
}

// The chair is fixed to the deck, the torso pivots at the waist, the helmet
// follows its own glance, and one forearm reaches independently.
export function watch(
  material: ShaderMaterial,
  x: number,
  y: number,
  z: number,
  yaw: number,
  phase: number,
  standing = false,
) {
  const root = new Group()
  root.position.set(x, y, z)
  root.rotation.y = yaw
  const lower = new Shell(),
    body = new Shell(),
    head = new Shell(),
    hand = new Shell()
  if (!standing) seat(lower)
  for (const sign of [-1, 1]) {
    const knee: Point = [sign * 0.13, 0.482, standing ? -0.04 : -0.403]
    const ankle: Point = [sign * 0.154, 0.094, standing ? 0.031 : -0.39]
    lower.tube([sign * 0.107, standing ? 0.929 : 0.56, 0], knee, 0.107, suit, 10, 0, 0.081)
    lower.tube(knee, ankle, 0.083, dark, 10, 0, 0.064)
    lower.plate(ankle[0], 0.075, ankle[2] - 0.054, 0.135, 0.147, 0.268, joint, 0.029)
  }
  root.add(lower.mesh(material))
  body.profile(
    [0, 0, 0],
    [
      [0, 0.168, 0.134],
      [0.18, 0.151, 0.111],
      [0.297, 0.183, 0.141],
      [0.462, 0.237, 0.145],
      [0.527, 0.184, 0.116],
      [0.571, 0.083, 0.081],
    ],
    suit,
    14,
  )
  body.profile(
    [0, 0.46, 0.012],
    [
      [0, 0.246, 0.152],
      [0.046, 0.235, 0.143],
      [0.111, 0.096, 0.095],
    ],
    steel,
    12,
  )
  body.tube([0, 0.529, 0], [0, 0.62, 0], 0.118, joint)
  body.tube([0, 0.563, 0], [0, 0.574, 0], 0.12, diode, 16, 1.2)
  body.plate(0, 0.44, 0.15, 0.316, 0.054, 0.025, dark, 0.016)
  for (const sign of [-1, 1]) {
    body.plate(sign * 0.127, 0.44, 0.164, 0.044, 0.017, 0.009, gold, 0, 0.57)
    body.plate(sign * 0.104, 0.33, 0.119, 0.04, 0.198, 0.029, dark, 0.007)
    arm(sign > 0 ? hand : body, sign)
  }
  helmet(head)
  const trunk = body.mesh(material),
    helmetPart = head.mesh(material)
  trunk.position.y = standing ? 0.914 : 0.549
  helmetPart.position.set(0, 0.595, -0.024)
  const reaching = new Group(),
    rightArm = hand.mesh(material)
  reaching.position.set(0.191, 0.47, 0)
  rightArm.position.copy(reaching.position).negate()
  reaching.add(rightArm)
  trunk.add(helmetPart, reaching)
  root.add(trunk)
  return {
    root,
    update(time: number) {
      const t = time + phase
      trunk.rotation.x = -0.118 + 0.021 * Math.sin(t * 1.72)
      trunk.rotation.z = 0.031 * Math.sin(t * 0.83)
      helmetPart.rotation.y = 0.395 * Math.sin(t * 0.93 + Math.sin(t * 1.32))
      helmetPart.rotation.x = -0.1 + 0.12 * Math.sin(t * 1.19)
      reaching.rotation.x = 0.039 + 0.076 * Math.sin(t * 3.86 + 0.18 * Math.sin(t * 8.93))
    },
  }
}
