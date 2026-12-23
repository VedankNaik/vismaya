import { BufferGeometry, Float32BufferAttribute } from 'three/webgpu'
import { density, gravity, tension } from './flight'
import type { Release } from './formation'
import { smooth } from './spread'

function crestSpeed(depth: number, wavelength: number) {
  const k = 2 * Math.PI / wavelength
  return Math.sqrt((gravity / k + tension * k / density) * Math.tanh(k * depth))
}

// Shallow, stationary fresh water. Clip penetration at the bed and delay
// retraction as h/D falls (Van Hinsberg et al., Figs. 6–8).
export function basinImpact(release: Release, depth: number, age: number) {
  const { diameter, period } = release
  const { speed } = release.sample(release.contact)
  const transit = diameter / speed
  const weber = density * speed ** 2 * diameter / tension
  const reach = diameter * Math.min(2, 0.42 * weber ** 0.25)
  const penetration = Math.min(depth, reach)
  const bottom = 1.5 * penetration / speed
  const lift = bottom + period * Math.min(1.1, 0.24 * diameter / depth)
  const refill = lift + 0.52 * period
  const opening = Math.min(1, age / bottom)
  const cavity = penetration * opening * (2 - opening) * (1 - smooth((age - lift) / (refill - lift)))
  const rebound = 0.16 * penetration * Math.sin(Math.PI * Math.min(1, Math.max(0, (age - refill) / period))) ** 2
  const spread = Math.min(1, age / (2 * transit))
  const radius = reach * Math.sqrt(spread * (2 - spread))
  const rim = 0.34 * penetration * smooth(age / transit) * (1 - smooth((age - lift) / period))
  const speed12 = crestSpeed(depth, 0.012)
  const waves = [0.008, 0.012, 0.018].map(wavelength => ({
    wavelength, crest: radius + crestSpeed(depth, wavelength) * age,
  }))
  const amplitude = penetration * 0.055 * smooth(age / (2 * transit)) * Math.exp(-5 * age)
  function elevation(r: number) {
    if (!radius) return 0
    const x = r / radius
    const bowl = 1 - smooth((x - 0.18) / 0.72)
    const lip = 1 - smooth(Math.abs(x - 1) / 0.32)
    let height = (rebound - cavity) * bowl + rim * lip
    if (x > 1) {
      // Each component has a finite leading edge and a trailing trough.
      let packet = 0
      for (const { wavelength, crest } of waves) {
        const phase = (r - crest) / wavelength
        packet += Math.cos(2 * Math.PI * phase) * (1 - smooth(Math.abs(phase) / 0.9))
      }
      height += amplitude * smooth((x - 1) / 0.35) * packet / 3
    }
    return height
  }
  const reference = !release.formation && diameter === 0.0047 && release.height === 0.1103625 &&
    release.elongation === 0.05 && release.initialSpeed === 0 && release.drag
  return { cavity, rim, radius, rebound, refill, speed12, elevation, reference, crest: waves[1].crest }
}

export function shoreline(z: number) {
  return -0.075 * Math.sin(z * 6) + 0.009 * Math.sin(z * 54) + 0.003 * Math.sin(z * 240)
}

// A single indexed surface shares vertices across the axis and angular seam.
// The last annulus continues the calm plane beyond the visible ground.
export function createBasin(origin: number) {
  const sides = 160
  const rings = 256
  const geometry = new BufferGeometry()
  const vertices = [origin, 0, 0]
  const weights = [1]
  const indices = []
  const radii = Array.from({ length: rings }, (_, i) => {
    const t = (i + 1) / rings
    return i === rings - 1 ? 6 : 0.036 * t + 0.074 * t ** 2
  })
  for (const [ring, radius] of radii.entries()) {
    for (let j = 0; j < sides; j++) {
      const angle = 2 * Math.PI * j / sides
      const x = origin + radius * Math.cos(angle)
      const z = -radius * Math.sin(angle)
      vertices.push(x, 0, z)
      weights.push(smooth((x - shoreline(z) - 0.016) / 0.012))
      const a = 1 + ring * sides + j
      const b = 1 + ring * sides + (j + 1) % sides
      indices.push(ring ? a - sides : 0, a, b)
      if (ring) indices.push(a - sides, b, b - sides)
    }
  }
  const positions = new Float32BufferAttribute(vertices, 3)
  geometry.setAttribute('position', positions)
  geometry.setIndex(indices)
  function update({ elevation, radius }: ReturnType<typeof basinImpact>) {
    let amplitude = 0
    positions.setY(0, elevation(0))
    for (let i = 0; i < rings; i++) {
      const y = elevation(radii[i])
      if (radii[i] > 1.35 * radius) amplitude = Math.max(amplitude, Math.abs(y))
      for (let j = 1 + i * sides; j <= (i + 1) * sides; j++) positions.setY(j, y * weights[j])
    }
    positions.needsUpdate = true
    geometry.computeVertexNormals()
    return amplitude
  }
  return { geometry, update }
}
