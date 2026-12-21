import { SphereGeometry } from 'three/webgpu'
import { density, tension } from './flight'
import type { Release } from './formation'

const rings = 64
const sides = 96
export type Wetting = 'OTS' | 'Hydrophilic'

// Gorin et al., Fig. 4b, smooth OTS glass. See research/monsoon/glass.md
// for the fit and its limits. All times are relative to first contact.
function impactParameters(release: Release) {
  const { diameter } = release
  const { horizontal, vertical, speed } = release.sample(release.contact)
  const weber = density * speed ** 2 * diameter / tension
  const restWidth = Math.cbrt(2) * diameter // equal-volume hemisphere
  const maxWidth = Math.max(restWidth, 0.96 * diameter * weber ** 0.25)
  const timeToMax = Math.round(0.75 * maxWidth / speed * 1e6) / 1e6
  const recoilTime = 0.9 * Math.sqrt(density * diameter ** 3 / tension)
  const reference = diameter === 0.0024 && Math.abs(speed - 1.5) < 0.00005
  return { horizontal, vertical, speed, maxWidth, timeToMax, restWidth, recoilTime, reference }
}

// The timeline, inspector and film share one impact per applied release.
const impacts = new WeakMap<Release, ReturnType<typeof impactParameters>>()
export function spreading(release: Release) {
  let impact = impacts.get(release)
  if (!impact) {
    impact = impactParameters(release)
    impacts.set(release, impact)
  }
  return impact
}

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

// Sweep one meridian from the upper pole to the contact line. The slide
// closes the bottom. Keep a full row of triangles at the moving edge.
export function createFilm() {
  const geometry = new SphereGeometry(1, sides, rings, 0, 2 * Math.PI, 0, Math.PI - 0.001)
  const points = geometry.getAttribute('position')
  const radius = new Float64Array(rings + 1)
  const elevation = new Float64Array(rings + 1)

  function sample(release: Release, age: number, wetting: Wetting) {
    const { horizontal, vertical, speed, maxWidth, timeToMax, restWidth, recoilTime } = spreading(release)
    const progress = Math.min(1, age / timeToMax)
    const elapsed = Math.max(0, age - timeToMax) / recoilTime
    // Damped capillary return with zero radial velocity at maximum width.
    const phase = Math.PI * elapsed
    const decay = 1.8
    const remaining = Math.exp(-decay * elapsed) * (Math.cos(phase) + decay / Math.PI * Math.sin(phase))
    // The hydrophilic comparison pins the line while the rim drains.
    const footprint = age < timeToMax ? maxWidth * Math.sqrt(progress * (2 - progress))
      : wetting === 'Hydrophilic' ? maxWidth : restWidth + (maxWidth - restWidth) * remaining
    const cut = Math.min(1, speed * age / vertical)
    const arc = Math.acos(cut - 1)
    const extension = footprint / 2 - horizontal * Math.sin(arc)
    const flattened = smooth(cut)
    const rim = smooth(progress / 0.8) * (1 - smooth(elapsed / 0.6))
    let volume = 0
    let width = 0
    let height = 0
    for (let i = 0; i <= rings; i++) {
      const u = i / rings
      const angle = arc * u
      // Peel a skirt out of the bottom of the incoming ellipsoid, then
      // redistribute the rings across the disc as the upper pole descends.
      const skirt = horizontal * Math.sin(angle) + extension * u ** 6
      const r = Math.sin(Math.PI / 2 * u)
      radius[i] = (1 - flattened) * skirt + flattened * r * footprint / 2
      const cap = Math.cos(angle) - Math.cos(arc)
      const edge = Math.exp(-(((r - 0.91) / 0.085) ** 2))
      const sheet = (0.5 + 1.1 * edge) * Math.tanh(5 * cap)
      elevation[i] = vertical * ((1 - rim) * cap + rim * sheet)
      width = Math.max(width, 2 * radius[i])
      height = Math.max(height, elevation[i])
      // Signed frusta also account for slopes that rise towards the rim.
      if (i) {
        const a = radius[i - 1], b = radius[i]
        volume += Math.PI / 3 * (a * a + a * b + b * b) * (elevation[i - 1] - elevation[i])
      }
    }
    const scale = release.volume / volume
    for (let i = 0; i <= rings; i++) {
      for (let j = 0; j <= sides; j++) {
        const angle = 2 * Math.PI * j / sides
        points.setXYZ(i * (sides + 1) + j, -radius[i] * Math.cos(angle),
          elevation[i] * scale, radius[i] * Math.sin(angle))
      }
    }
    points.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    // The displayed mesh has polygonal rings. Report their volume, including
    // the small deficit relative to the continuous surface of revolution.
    const sector = 2 * Math.PI / sides
    return { width, height: height * scale, footprint, compression: flattened,
      volume: volume * scale * Math.sin(sector) / sector }
  }
  return { geometry, sample }
}
