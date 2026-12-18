import { Group, ShaderMaterial } from 'three'
import { Shell, Haze, dark, joint, steel, ceramic, ice, lamp, diode, edge, gold, red } from './fabrication'
import { Plot } from './plot'
import { watch } from './watch'

export type Cabin = ReturnType<typeof cabin>
export type Layout = 'flag' | 'flight' | 'optic' | 'network'

function strip(b: Shell, glow: Haze, x: number, y: number, z: number, w: number, h: number, color = ice) {
  b.plate(x, y, z, w, h, 0.008, color, 0, 1.35)
  glow.add(b, [x, y, z + 0.012], w * 1.56, h * 13, color, 0.37)
}

function touch(b: Shell, x: number, y: number, z: number, w: number, h: number, n: number) {
  b.plate(x, y, z, w, h, 0.022, joint, 0.016)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < n; i++) {
      const lit = (i * 37 + j * 11 + 1) % 13
      const paint = lit < 2 ? gold : lit < 5 ? diode : lit === 8 ? ice : steel
      b.plate(
        x + w * 0.92 * ((i + 0.5) / n - 0.5),
        y + h * 0.263 * (j - 1),
        z + 0.011,
        (w * 0.74) / n,
        h * 0.179,
        0.01,
        paint,
        0,
        paint === steel ? 0.1 : 1,
      )
    }
}

function consoleBank(b: Shell, plot: Plot, glow: Haze, sign: number) {
  const color = sign > 0 ? gold : diode
  b.plate(0, -0.114, -0.056, 0.814, 0.596, 0.128, dark, 0.063)
  b.plate(0, 0, 0.001, 0.795, 0.431, 0.045, ceramic, 0.032)
  b.plate(0, 0, 0.019, 0.778, 0.416, 0.026, joint, 0.028)
  plot.screen(sign < 0 ? 'condition' : 'nav', b.frame, [0, 0.011, 0.034], 0.706, 0.351)
  for (const k of [-1, 1]) {
    b.plate(0.371 * k, 0.021, 0.034, 0.01, 0.165, 0.006, steel)
    b.plate(0.371 * k, 0.14, 0.035, 0.01, 0.051, 0.006, color, 0, 1.4)
    b.plate(0.235 * k, -0.187, 0.034, 0.135, 0.016, 0.006, steel)
    for (let j = 0; j < 4; j++)
      b.plate(k * (0.107 - j * 0.014), -0.188, 0.035, 0.007, 0.009, 0.005, j > 0 ? gold : ice, 0, 1)
  }
  b.at([0, -0.256, 0.085], [-0.745, 0, 0], () => {
    b.plate(0, 0, -0.035, 0.802, 0.182, 0.079, dark, 0.024)
    touch(b, -0.111, 0, 0.011, 0.507, 0.152, 12)
    for (let i = 0; i < 3; i++) {
      b.at([0.191 + i * 0.073, 0, 0.016], [Math.PI / 2, 0, 0], () => {
        b.profile(
          [0, 0, 0],
          [
            [0, 0.032, 0.032],
            [0.017, 0.032, 0.032],
            [0.025, 0.027, 0.027],
          ],
          i === 2 ? gold : steel,
          12,
        )
        b.tube([0, 0.025, 0], [0, 0.03, 0], 0.017, joint)
      })
    }
  })
  glow.add(b, [0, 0, 0.05], 1.34, 0.77, color, 0.079)
}

// A raised command station with a lower watch floor beyond. Dials and haptic
// controls belong to the room mesh. All readouts are projected onto their glass.
function command(b: Shell, plot: Plot, glow: Haze, flight: boolean) {
  for (const sign of [-1, 1]) {
    b.at([sign * 1.06, -0.67, -1.664], [-0.376, -sign * 0.48, 0], () => {
      consoleBank(b, plot, glow, sign)
    })
    b.plate(sign * 1.08, -1.286, -1.876, 0.36, 0.733, 0.404, steel, 0.09)
    b.plate(sign * 0.524, -0.924, -1.626, 0.13, 0.292, 0.238, dark, 0.038)
    strip(b, glow, sign * 0.525, -0.803, -1.501, 0.103, 0.008, gold)
  }
  b.plate(0, -1.19, -1.694, 1.75, 0.663, 0.418, dark, 0.082)
  b.at([0, -0.959, -1.391], [-0.95, 0, 0], () => {
    b.plate(0, 0, -0.018, 1.193, 0.465, 0.103, steel, 0.055)
    touch(b, -0.37, 0.024, 0.043, 0.264, 0.332, 5)
    touch(b, 0.37, 0.024, 0.043, 0.264, 0.332, 5)
    b.plate(0, 0.001, 0.042, 0.353, 0.314, 0.02, joint, 0.027)
    for (let i = 0; i < 17; i++)
      b.plate(0, 0.128 - i * 0.016, 0.053, 0.295, 0.005, 0.007, i === 0 ? ice : dark, 0, 0.48)
  })
  b.profile(
    [0, -1.66, -2.69],
    [
      [0, 0.459, 0.459],
      [0.161, 0.347, 0.347],
      [0.311, 0.347, 0.347],
      [0.399, 0.707, 0.707],
      [0.508, 0.73, 0.73],
      [0.563, 0.679, 0.679],
    ],
    dark,
    32,
  )
  b.tube([0, -1.189, -2.69], [0, -1.173, -2.69], 0.731, diode, 32, 1.9)
  b.tube([0, -1.097, -2.69], [0, -1.089, -2.69], 0.563, ice, 32, 1.6)
  b.tube([0, -1.089, -2.69], [0, -1.081, -2.69], 0.542, steel, 32)
  glow.add(b, [0, -1.06, -2.3], 1.53, 0.66, diode, 0.34)
  b.at([0, -0.766, -2.836], [-1.09, 0, 0], () => {
    plot.screen('scope', b.frame, [0, 0, 0], 1.373, 1.373)
    glow.add(b, [0, 0, 0.003], 1.65, 1.83, diode, 0.143)
  })
  if (flight) return
  for (const sign of [-1, 1]) {
    b.plate(sign * 2.8, -1.21, -2.08, 3.27, 0.376, 0.168, dark, 0.076)
    b.tube([sign * 1.185, -0.951, -2.08], [sign * 4.44, -0.951, -2.08], 0.039, steel)
    for (let i = 0; i < 6; i++) {
      b.plate(sign * (1.25 + i * 0.613), -1.315, -2.054, 0.052, 0.733, 0.132, steel, 0.012)
      strip(b, glow, sign * (1.552 + i * 0.613), -1.129, -1.99, 0.475, 0.012)
    }
  }
}

function desk(b: Shell, p: Plot, glow: Haze, side: number, standing: boolean) {
  b.plate(0, 0.445, -0.772, 1.472, 0.779, 0.491, dark, 0.087)
  b.plate(0, 0.782, -0.679, 1.65, 0.105, 0.624, steel, 0.036)
  b.at([0, 0.798, -0.525], [-1.33, 0, 0], () => {
    b.plate(0, 0, 0, 1.536, 0.33, 0.078, joint, 0.058)
    touch(b, -0.399, 0, 0.042, 0.607, 0.288, 11)
    touch(b, 0.399, 0, 0.042, 0.607, 0.288, 11)
  })
  b.at([0, 1.165, -0.94], [-0.187, 0, 0], () => {
    b.plate(0, 0, -0.02, 1.392, 0.72, 0.07, steel, 0.054)
    b.plate(0, 0, 0.022, 1.367, 0.695, 0.021, joint, 0.038)
    p.screen(
      standing ? (side < 0 ? 'signals' : 'telemetry') : side < 0 ? 'flight' : 'tracking',
      b.frame,
      [0, 0, 0.035],
      1.298,
      0.641,
    )
    glow.add(b, [0, 0, 0.045], 1.85, 1.214, diode, 0.085)
    for (const sign of [-1, 1]) {
      b.plate(sign * 0.798, 0, -0.02, 0.181, 0.626, 0.08, dark, 0.029)
      for (let i = 0; i < 12; i++) {
        b.plate(
          sign * 0.798,
          0.229 - i * 0.041,
          0.026,
          0.107,
          0.018,
          0.014,
          (i * 13) % 7 < 2 ? gold : diode,
          0,
          0.76,
        )
      }
    }
  })
  strip(b, glow, 0, 0.665, -0.518, 1.293, 0.016)
}

function wall(b: Shell, glow: Haze, width: number) {
  const count = Math.ceil(width / 1.3),
    unit = width / count
  b.plate(0, 0.15, -0.11, width, 4.95, 0.166, joint)
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + (i + 0.5) * unit
    for (let j = 0; j < 3; j++) {
      const y = -1.302 + j * 1.457
      b.plate(x, y, 0, unit - 0.023, 1.434, 0.11, dark, 0.044)
      b.plate(x, y, 0.046, unit - 0.123, 1.341, 0.072, steel, 0.098)
      b.plate(x, y, 0.079, unit - 0.16, 1.296, 0.018, dark, 0.087)
      b.plate(x, y + 0.48, 0.092, unit - 0.34, 0.108, 0.033, joint, 0.011)
    }
    b.plate(x - unit / 2, 0.145, 0.094, 0.13, 4.832, 0.184, steel, 0.025)
    b.plate(x, 1.454, 0.149, unit - 0.115, 0.223, 0.263, joint, 0.041)
    strip(b, glow, x, 1.451, 0.287, unit - 0.219, 0.046, lamp)
    b.plate(x, -1.283, 0.154, unit - 0.095, 0.243, 0.265, joint, 0.024)
    strip(b, glow, x, -1.261, 0.29, unit - 0.228, 0.025)
  }
}

/** One continuous panoramic opening, framed by a structural arch that carries
 * the header display and a pair of suspended light banks. */
function canopy(b: Shell, plot: Plot, glow: Haze) {
  b.plate(0, -1.719, -6.68, 10.48, 1.288, 0.348, dark, 0.09)
  b.plate(0, -1.109, -6.48, 10.59, 0.155, 0.484, steel, 0.043)
  b.plate(0, -1.166, -6.235, 10.24, 0.112, 0.033, joint, 0.015)
  b.plate(0, 2.64, -6.523, 10.356, 1.079, 0.494, dark, 0.142)
  b.plate(0, 2.194, -6.31, 10.309, 0.246, 0.491, steel, 0.071)
  b.plate(0, 2.172, -6.044, 10.29, 0.151, 0.12, joint, 0.025)
  b.plate(0, 2.685, -6.002, 10.405, 0.69, 0.401, steel, 0.047)
  b.plate(0, 2.457, -5.823, 2.733, 0.423, 0.115, dark, 0.072)
  b.plate(0, 2.419, -5.73, 2.623, 0.32, 0.037, joint, 0.048)
  plot.screen('title', b.frame, [0, 2.419, -5.68], 2.5, 0.256)
  plot.screen('compass', b.frame, [0, 1.679, -6.178], 4.628, 0.463)
  for (const sign of [-1, 1]) {
    b.plate(sign * 2.915, 2.35, -5.942, 2.658, 0.288, 0.427, dark, 0.038)
    b.plate(sign * 2.905, 2.333, -5.691, 2.411, 0.104, 0.114, joint, 0.017)
    strip(b, glow, sign * 2.905, 2.333, -5.625, 2.159, 0.049)
    glow.add(b, [sign * 2.905, 2.334, -5.469], 3.95, 1.184, diode, 0.176)
    for (let i = 0; i < 16; i++) {
      b.plate(sign * (0.712 + i * 0.17), 2.117, -5.949, 0.092, 0.019, 0.018, i % 5 ? dark : gold, 0, 0.71)
    }
    strip(b, glow, sign * 2.591, -1.167, -6.214, 4.561, 0.024, gold)
    for (let i = 0; i < 6; i++) {
      b.plate(sign * (0.388 + i * 0.786), 2.183, -5.974, 0.731, 0.059, 0.031, steel, 0.018)
      b.plate(sign * (0.388 + i * 0.786), 2.084, -6.233, 0.65, 0.045, 0.177, joint)
    }
    b.at([sign * 5.555, 0.376, -4.714], [0, -sign * 1.331, 0], () => {
      b.plate(0, 2.19, 0, 3.581, 0.993, 0.405, dark, 0.088)
      b.plate(0, -2.095, 0, 3.62, 1.234, 0.405, dark, 0.092)
      b.plate(0, 1.839, 0.136, 3.59, 0.346, 0.448, steel, 0.065)
      strip(b, glow, 0, 1.828, 0.371, 3.213, 0.038)
      b.plate(0, -1.421, 0.136, 3.59, 0.132, 0.432, steel, 0.024)
      strip(b, glow, 0, -1.438, 0.359, 3.213, 0.018, gold)
    })
    b.at([sign * 4.62, 1.98, -6.03], [0, 0, -sign * 0.536], () => {
      b.plate(0, 0, 0.015, 1.748, 0.493, 0.665, dark, 0.111)
      b.tube([-0.68, -0.243, 0.29], [0.67, -0.243, 0.29], 0.04, steel)
      b.tube([-0.447, -0.245, 0.289], [0.57, -0.245, 0.289], 0.043, gold, 8, 0.75)
      b.tube([-0.51, -0.267, 0.041], [0.58, -0.267, 0.041], 0.031, joint)
      for (let k = 0; k < 5; k++) b.plate(-0.48 + k * 0.24, -0.265, 0.118, 0.041, 0.073, 0.287, steel, 0.016)
      b.plate(0, -0.033, 0.36, 1.629, 0.271, 0.151, steel, 0.035)
      b.plate(0, -0.031, 0.443, 1.387, 0.159, 0.035, joint, 0.027)
      for (let i = 0; i < 12; i++)
        b.plate(
          -0.578 + i * 0.104,
          -0.03,
          0.476,
          0.053,
          0.119,
          0.062,
          i < 2 ? gold : steel,
          0,
          i < 2 ? 1.3 : 0,
        )
    })
  }
  for (let i = -3; i <= 3; i++) {
    b.plate(i * 1.378, 2.763, -1.08, 1.355, 0.161, 10.783, steel, 0.027)
    for (let j = 0; j < 6; j++) {
      b.plate(i * 1.378, 2.634, -5.082 + j * 1.687, 1.269, 0.109, 1.636, dark, 0.031)
      b.plate(i * 1.378, 2.564, -5.082 + j * 1.687, 1.121, 0.061, 1.487, joint, 0.014)
    }
    if (i !== 0) {
      b.plate(i * 1.378, 2.408, -0.861, 0.265, 0.215, 9.631, joint, 0.036)
      for (let j = 0; j < 5; j++) {
        b.plate(i * 1.378, 2.295, -4.512 + j * 1.858, 0.047, 0.026, 1.606, ice, 0.008, 0.83)
      }
    }
  }
}

function bulkheads(b: Shell, p: Plot, glow: Haze) {
  b.plate(0, -2.216, -1.184, 12.349, 0.183, 11.001, joint)
  b.plate(0, -1.924, 0.893, 12.349, 0.474, 6.104, dark)
  b.plate(0, 2.898, -1.188, 12.349, 0.208, 11.19, joint)
  for (let i = -5; i <= 5; i++)
    for (let j = 0; j < 10; j++) {
      b.plate(i * 1.065, j < 4 ? -2.088 : -1.648, j * 1.041 - 5.856, 1.05, 0.087, 1.026, steel, 0.025)
    }
  b.at([0, 0, 3.886], [0, Math.PI, 0], () => {
    wall(b, glow, 12.154)
    b.plate(0, -0.065, 0.385, 2.679, 3.478, 0.518, joint, 0.308)
    b.plate(0, -0.065, 0.609, 2.304, 3.177, 0.154, steel, 0.279)
    for (const sign of [-1, 1]) {
      b.plate(sign * 0.514, -0.103, 0.678, 1.009, 2.983, 0.069, dark, 0.131)
      b.plate(sign * 0.93, -0.087, 0.741, 0.044, 2.409, 0.042, diode, 0, 1.5)
      b.plate(sign * 0.071, 0.102, 0.741, 0.136, 0.355, 0.09, joint, 0.022)
    }
    b.plate(0, 1.142, 0.724, 1.801, 0.232, 0.115, joint, 0.031)
    p.screen('title', b.frame, [0, 1.142, 0.792], 1.73, 0.173)
    strip(b, glow, 0, 1.519, 0.667, 2.088, 0.048, gold)
  })
  for (const sign of [-1, 1]) {
    b.at([sign * 5.934, 0, 0.362], [0, (-sign * Math.PI) / 2, 0], () => {
      wall(b, glow, 7.273)
      b.plate(-sign * 3.312, 0.279, 0.213, 0.507, 5.086, 0.428, dark, 0.083)
      b.plate(-sign * 3.312, 0.279, 0.46, 0.197, 4.675, 0.127, joint, 0.045)
      b.plate(-sign * 3.312, 0.279, 0.532, 0.055, 4.174, 0.026, gold, 0.01, 1.28)
    })
    b.plate(sign * 1.522, -1.587, 0.657, 0.078, 0.035, 5.37, diode, 0, 1.26)
  }
}

function shipStation(b: Shell, p: Plot, glow: Haze, material: ShaderMaterial, layout: Layout) {
  canopy(b, p, glow)
  bulkheads(b, p, glow)
  command(b, p, glow, false)
  const crew: ReturnType<typeof watch>[] = []
  function watchDesk(x: number, y: number, z: number, yaw: number, standing = false) {
    b.at([x, y, z], [0, yaw, 0], () => {
      if (standing) b.at([0, 0.363, 0], [0, 0, 0], () => desk(b, p, glow, Math.sign(x), standing))
      else desk(b, p, glow, Math.sign(x), standing)
    })
    if (layout !== 'network') crew.push(watch(material, x, y, z, yaw, crew.length * 2.881, standing))
  }
  for (const s of [-1, 1]) {
    b.plate(s * 2.283, -1.933, -4.061, 2.022, 0.258, 2.687, dark, 0.093)
    b.plate(s * 2.283, -1.823, -4.061, 1.96, 0.043, 2.6, steel, 0.086)
    watchDesk(s * 2.287, -1.804, -3.852, s * 0.355)
    watchDesk(s * 4.056, -2.027, -4.817, -s * 0.136, true)
    for (let i = 0; i < 2; i++) watchDesk(s * 4.467, -1.596, -0.894 + 2.203 * i, -s * Math.PI * 0.5)
  }
  return crew
}

function closeCabin(b: Shell, p: Plot, glow: Haze, optic: boolean) {
  const color = optic ? red : ice
  if (optic) {
    // Three nested concentric plates around the optical opening.
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 48; i++) {
        b.at([0, 0, -3.63 - j * 0.29], [0, 0, (Math.PI * i) / 24], () => {
          const axis = (i * Math.PI) / 24
          const radius = (2.22 + j * 0.09) / Math.sqrt(1 - 0.721 * Math.sin(axis) ** 2)
          b.plate(0, radius + 0.678, 0, 1.342, 1.357, 0.415, dark, 0.076)
          b.plate(0, radius + 0.063, 0.208, 0.534, 0.146, 0.166, steel, 0.045)
          if (i % 3 !== 0) strip(b, glow, 0, radius + 0.049, 0.3, 0.327, 0.018, color)
        })
      }
    for (let i = 0; i < 24; i++) {
      b.at([0, 0, -3.61], [0, 0, (Math.PI * i) / 12], () => {
        const v = (i * Math.PI) / 12
        const radius = 2.151 / Math.sqrt(1 - 0.721 * Math.sin(v) ** 2)
        b.tube([0, radius + 0.184, 0.162], [0, radius + 0.168, 5.316], 0.143, joint)
        for (let j = 0; j < 12; j++) {
          b.tube(
            [0, radius + 0.017, 0.212 + j * 0.429],
            [0, radius + 0.017, 0.438 + j * 0.429],
            0.021,
            red,
            6,
            1.42,
          )
        }
      })
    }
  } else {
    b.plate(0, 2.68, -3.95, 9.335, 1.172, 0.863, dark, 0.07)
    for (const sign of [-1, 1]) {
      b.at([sign * 3.512, 1.827, -3.65], [0, 0, -sign * 0.558], () => {
        b.plate(0, 0, 0, 2.847, 0.522, 0.52, dark, 0.074)
        strip(b, glow, 0, -0.136, 0.27, 2.519, 0.026, color)
      })
      b.at([sign * 4.195, 0.144, -3.615], [0, 0, -sign * 0.153], () => {
        b.plate(0, 0, 0, 0.54, 3.824, 0.671, steel, 0.046)
        b.plate(0, 0, 0.376, 0.398, 3.806, 0.135, dark, 0.033)
      })
    }
  }
  b.plate(0, -2.467, -3.985, 10.203, 2.027, 0.486, dark, 0.072)
  b.plate(0, -1.768, -3.637, 8.374, 0.508, 0.732, steel, 0.063)
  b.plate(0, -1.574, -3.268, 8.362, 0.161, 0.136, joint, 0.037)
  strip(b, glow, 0, -1.545, -3.197, 7.918, 0.021, color)
  b.plate(0, -1.72, -1.267, 9.308, 0.377, 5.176, joint)
  b.plate(0, 2.627, -1.118, 10.932, 0.341, 5.669, joint)
  b.plate(0, 0.131, 1.322, 10.372, 5.098, 0.308, dark)
  b.plate(0, 1.619, -3.477, 1.595, 0.254, 0.207, dark, 0.053)
  p.screen('title', b.frame, [0, 1.619, -3.371], 1.467, 0.147)
  p.screen('compass', b.frame, [0, 1.231, -3.428], 3.163, 0.316)
  for (const sign of [-1, 1]) {
    b.at([sign * 4.496, 0.12, -1.198], [0, (-sign * Math.PI) / 2, 0], () => wall(b, glow, 5.558))
    b.at([sign * 2.41, -0.9, -3.527], [-0.245, -sign * 0.452, 0], () => {
      b.plate(0, 0, 0, 1.354, 0.754, 0.241, steel, 0.046)
      p.screen(sign < 0 ? 'tracking' : 'power', b.frame, [0, 0, 0.126], 1.305, 0.66)
    })
    b.plate(sign * 2.484, -1.83, -1.071, 1.616, 1.628, 3.342, dark, 0.264)
    b.plate(sign * 2.212, -1.09, -1.265, 1.182, 0.216, 2.344, steel, 0.092)
    b.plate(sign * 1.733, -0.978, -1.299, 0.022, 0.041, 2.341, color, 0, 0.824)
  }
  command(b, p, glow, true)
}

export function cabin(layout: Layout, material: ShaderMaterial) {
  const b = new Shell(),
    p = new Plot(),
    glow = new Haze()
  const root = new Group()
  const crew = layout === 'flag' || layout === 'network' ? shipStation(b, p, glow, material, layout) : []
  if (layout === 'flight' || layout === 'optic') closeCabin(b, p, glow, layout === 'optic')
  root.add(b.mesh(material), p.mesh(), glow.mesh())
  for (const member of crew) root.add(member.root)
  return { root, p, crew }
}
