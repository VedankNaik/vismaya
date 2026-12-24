import { SphereGeometry } from 'three/webgpu'
import type { Release } from './formation'
import { glassProfile, type Wetting } from './glass'
import { limestoneImpact, limestoneProfile, pinnedEdge } from './limestone'
import { smooth } from './spread'
import type { stoneProfile } from './stone'

type FilmSurface = Wetting | 'Limestone' | ReturnType<typeof stoneProfile>

const rings = 64
const sides = 96

// Sweep one meridian from the upper pole to the contact line. The solid
// closes the bottom. Keep a full row of triangles at the moving edge.
export function createFilm(grainAt: (x: number, z: number) => number) {
  const geometry = new SphereGeometry(1, sides, rings, 0, 2 * Math.PI, 0, Math.PI - 0.001)
  const points = geometry.getAttribute('position')
  const radius = new Float64Array(rings + 1)
  const elevation = new Float64Array(rings + 1)
  const outlines = new WeakMap<Release, Float64Array>()

  function surfaceProfile(release: Release, age: number, sample: FilmSurface) {
    if (typeof sample !== 'string') return { ...sample, edge: undefined }
    if (sample !== 'Limestone') return { ...glassProfile(release, age, sample), edge: undefined }
    let edge = outlines.get(release)
    if (!edge) {
      edge = pinnedEdge(sides, limestoneImpact(release).maxWidth / 2, grainAt)
      outlines.set(release, edge)
    }
    return { ...limestoneProfile(release, age), edge }
  }

  function sample(release: Release, age: number, surface: FilmSurface, retained: number) {
    const { horizontal, vertical, speed } = release.sample(release.contact)
    const { footprint, profile, edge } = surfaceProfile(release, age, surface)
    const cut = Math.min(1, speed * age / vertical)
    const arc = Math.acos(cut - 1)
    const extension = footprint / 2 - horizontal * Math.sin(arc)
    const flattened = smooth(cut)
    let volume = 0
    let width = 0
    let height = 0
    let crest = 0
    for (let i = 0; i <= rings; i++) {
      const u = i / rings
      const angle = arc * u
      // Peel a skirt out of the bottom of the incoming ellipsoid, then
      // redistribute the rings across the disc as the upper pole descends.
      const skirt = horizontal * Math.sin(angle) + extension * u ** 6
      const r = Math.sin(Math.PI / 2 * u)
      // On stone, spread the extension alone until the equator arrives.
      // Narrowing the incoming body here pushes its pole back up at first touch.
      radius[i] = typeof surface === 'object'
        ? horizontal * Math.sin(angle) + extension * ((1 - flattened) * u ** 6 + flattened * r)
        : (1 - flattened) * skirt + flattened * r * footprint / 2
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
    const sector = 2 * Math.PI / sides
    let scale = retained / volume
    if (typeof surface === 'object') scale *= sector / Math.sin(sector)
    for (let i = 0; i <= rings; i++) {
      // Let the centre round off as surface tension draws the rim inward.
      const distortion = flattened * Math.sin(Math.PI / 2 * i / rings) ** 4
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
