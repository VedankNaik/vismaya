import { density, gravity, tension } from './flight'
import type { Release } from './formation'

// The square extends past the contact line so the outermost samples
// have space for interpolation. Coordinates are in peak radii.
const size = 32
const span = 2.5
const count = size * size
const basis = Float64Array.from({ length: count }, (_, i) => {
  const mode = Math.floor(i / size)
  return Math.sqrt((mode ? 2 : 1) / size) * Math.cos(Math.PI * mode * (i % size + 0.5) / size)
})
const inverse = basis.map((_, i) => basis[(i % size) * size + Math.floor(i / size)])

// One cosine transform along each axis. Transposing the result of
// each pass lets both passes read contiguous rows.
function transform(input: Float64Array, matrix: Float64Array, output: Float64Array) {
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      let sum = 0
      for (let k = 0; k < size; k++) sum += input[row * size + k] * matrix[col * size + k]
      output[col * size + row] = sum
    }
  }
}

function cubic(a: number, b: number, c: number, d: number, t: number) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}

// Linear gravity-capillary waves on a finite-depth layer. Solve the
// initial displacement once and evaluate every mode at the requested
// time, including when seeking backwards. See research/monsoon/stone.md.
export function createFilmWaves(release: Release, radius: number, edge: Float64Array) {
  const { speed } = release.sample(release.contact)
  const depth = release.volume / (Math.PI * radius ** 2)
  const field = new Float64Array(count)
  const scratch = new Float64Array(count)
  const initial = new Float64Array(count)
  const sine = new Float64Array(count)
  const frequency = new Float64Array(count)
  const damping = new Float64Array(count)
  const amplitudes = new Float64Array(count)
  const scale = size / span
  const middle = (size - 1) / 2
  const inflow = Math.min(0.35 * speed, 1.4 * Math.sqrt(tension / (density * depth)))
  for (let i = 0; i < count; i++) {
    const x = i % size, y = Math.floor(i / size)
    const r = Math.hypot(x - middle, y - middle) / scale
    const angle = Math.atan2(y - middle, middle - x)
    const sector = Math.round(angle * edge.length / (2 * Math.PI))
    const grain = edge[(sector + edge.length) % edge.length] - 1
    // The raised lip starts at different distances and heights around
    // the stone. Its energy disperses across both horizontal directions.
    const lip = Math.exp(-(((r - 0.82 - grain) / 0.105) ** 2))
    field[i] = (1.35 + 5 * grain) * lip - 0.38 * Math.exp(-3 * r * r)
    // Water continues inward when the edge stops. The initial rate
    // of depth change is minus the divergence of this radial flow.
    const offset = r - 0.7 - grain
    const flux = Math.exp(-((offset / 0.17) ** 2))
    amplitudes[i] = inflow / radius * flux * (2 - 2 * r * offset / 0.17 ** 2)
    const k = Math.PI * Math.hypot(x, y) / (span * radius)
    frequency[i] = Math.sqrt((gravity + tension * k * k / density) * k * Math.tanh(k * depth))
    damping[i] = 3 * Math.sqrt(tension / (density * radius ** 3)) + 0.000014 * k ** 2
  }
  function transform2D(input: Float64Array, matrix: Float64Array, output: Float64Array) {
    transform(input, matrix, scratch)
    transform(scratch, matrix, output)
  }
  transform2D(field, basis, initial)
  transform2D(amplitudes, basis, sine)
  initial[0] = 0 // the mean depth comes from the volume of the release
  sine[0] = 0
  for (let i = 1; i < count; i++) sine[i] /= frequency[i]

  function row(i: number, t: number) {
    return cubic(field[i - 1], field[i], field[i + 1], field[i + 2], t)
  }
  function sample(x: number, z: number) {
    const u = middle + x * scale, v = middle + z * scale
    const i = Math.floor(v) * size + Math.floor(u)
    const t = u - Math.floor(u)
    return cubic(row(i - size, t), row(i, t), row(i + size, t), row(i + 2 * size, t), v - Math.floor(v))
  }
  return (time: number, weight: number) => {
    for (let i = 0; i < count; i++) {
      const phase = frequency[i] * time
      amplitudes[i] = (initial[i] * Math.cos(phase) + sine[i] * Math.sin(phase)) * Math.exp(-damping[i] * time)
    }
    transform2D(amplitudes, inverse, field)
    // Keep a continuous film through deep troughs. The final triangle
    // integration restores the release volume after this limit.
    return (x: number, z: number) => Math.max(0.08, 1 + weight * sample(x, z))
  }
}
