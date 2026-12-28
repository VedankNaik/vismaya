import { SphereGeometry } from 'three/webgpu'
import type { Release } from './formation'
import { glassProfile, type Wetting } from './glass'
import { limestoneImpact, limestoneProfile, pinnedEdge } from './limestone'
import { smooth } from './spread'
import type { stoneProfile } from './stone'

type FilmSurface = Wetting | 'Limestone' | ReturnType<typeof stoneProfile>

const rings = 64
const sides = 96
const sector = 2 * Math.PI / sides
// A faceted sphere loses volume both between sectors and between rings.
// Restore it laterally at handoff so volume correction cannot lift the pole.
const radialCorrection = Math.sqrt(sector / Math.sin(sector) * 2 / (1 + Math.cos(Math.PI / rings))) - 1

// Sweep one meridian from the upper pole to the contact line. The solid
// closes the bottom. Keep a full row of triangles at the moving edge.
export function createFilm(grainAt: (x: number, z: number) => number) {
  const geometry = new SphereGeometry(1, sides, rings, 0, 2 * Math.PI, 0, Math.PI - 0.001)
  const points = geometry.getAttribute('position')
  const radius = new Float64Array(rings + 1)
  const elevation = new Float64Array(rings + 1)
  const outlines = new WeakMap<Release, Map<number, Float64Array>>()

  function outline(release: Release, radius: number) {
    let samples = outlines.get(release)
    if (!samples) {
      samples = new Map()
      outlines.set(release, samples)
    }
    let edge = samples.get(radius)
    if (!edge) {
      edge = pinnedEdge(sides, radius, grainAt)
      samples.set(radius, edge)
    }
    return edge
  }

  function surfaceProfile(release: Release, age: number, sample: FilmSurface) {
    if (typeof sample !== 'string') {
      const edge = sample.pinning ? outline(release, sample.pinnedRadius) : undefined
      return { ...sample, edge, preservePole: true }
    }
    if (sample !== 'Limestone') return { ...glassProfile(release, age, sample), edge: undefined, preservePole: false, pinning: 0 }
    const edge = outline(release, limestoneImpact(release).maxWidth / 2)
    return { ...limestoneProfile(release, age), edge, preservePole: false, pinning: 1 }
  }

  function sample(release: Release, age: number, surface: FilmSurface, retained: number) {
    const { horizontal, vertical, speed } = release.sample(release.contact)
    const { footprint, profile, edge, preservePole, pinning } = surfaceProfile(release, age, surface)
    const cut = Math.min(1, speed * age / vertical)
    const arc = Math.acos(cut - 1)
    const flattened = smooth(cut)
    const bodyRadius = horizontal * (1 + (preservePole ? radialCorrection * (1 - flattened) : 0))
    const extension = footprint / 2 - bodyRadius * Math.sin(arc)
    let volume = 0
    let width = 0
    let height = 0
    let crest = 0
    for (let i = 0; i <= rings; i++) {
      const u = i / rings
      const angle = arc * u
      // Peel a skirt out of the bottom of the incoming ellipsoid, then
      // redistribute the rings across the disc as the upper pole descends.
      const skirt = bodyRadius * Math.sin(angle) + extension * u ** 6
      const r = Math.sin(Math.PI / 2 * u)
      // On stone, spread the extension alone until the equator arrives.
      // Narrowing the incoming body here pushes its pole back up at first touch.
      const disc = preservePole ? bodyRadius * Math.sin(angle) + extension * r : r * footprint / 2
      radius[i] = (1 - flattened) * skirt + flattened * disc
      const cap = Math.cos(angle) - Math.cos(arc)
      elevation[i] = vertical * profile(r, cap)
      width = Math.max(width, 2 * radius[i])
      if (elevation[i] > height) {
        height = elevation[i]
        crest = radius[i]
      }
      // Signed frusta also account for slopes that rise towards the rim.
      if (i) {
        const a = radius[i - 1], b = radius[i]
        volume += Math.PI / 3 * (a * a + a * b + b * b) * (elevation[i - 1] - elevation[i])
      }
    }
    let scale = retained / volume
    if (preservePole) scale *= sector / Math.sin(sector)
    for (let i = 0; i <= rings; i++) {
      // Let the centre round off as surface tension draws the rim inward.
      const radial = Math.sin(Math.PI / 2 * i / rings)
      const distortion = pinning * (preservePole ? radial ** 2 : flattened * radial ** 4)
      for (let j = 0; j <= sides; j++) {
        const angle = 2 * Math.PI * j / sides
        const r = radius[i] * (edge ? 1 + distortion * (edge[j % sides] - 1) : 1)
        points.setXYZ(i * (sides + 1) + j, -r * Math.cos(angle),
          elevation[i] * scale, r * Math.sin(angle))
      }
    }
    // The rock edge breaks axial symmetry. Integrate each triangle's
    // signed projection onto the ground times its mean elevation.
    let meshVolume = volume * scale * Math.sin(sector) / sector
    if (edge && retained > 0) {
      const indices = geometry.index!.array
      let sum = 0
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i], b = indices[i + 1], c = indices[i + 2]
        const area = (points.getZ(b) - points.getZ(a)) * (points.getX(c) - points.getX(a))
          - (points.getX(b) - points.getX(a)) * (points.getZ(c) - points.getZ(a))
        sum += area * (points.getY(a) + points.getY(b) + points.getY(c))
      }
      const correction = retained / (sum / 6)
      for (let i = 0; i < points.count; i++) points.setY(i, points.getY(i) * correction)
      scale *= correction
      meshVolume = sum / 6 * correction
    }
    points.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    return { width, height: height * scale, crest, footprint, compression: flattened, volume: meshVolume }
  }
  return { geometry, sample }
}
