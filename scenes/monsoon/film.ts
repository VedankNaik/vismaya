import { SphereGeometry } from 'three/webgpu'
import type { Release } from './formation'
import { glassProfile, type Wetting } from './glass'
import { limestoneImpact, limestoneProfile, pinnedEdge } from './limestone'
import { smooth } from './spread'
import type { stoneProfile } from './stone'
import { createFilmWaves } from './film-waves'

type FilmSurface = Wetting | 'Limestone' | ReturnType<typeof stoneProfile>

const rings = 64
const sides = 96
const sector = 2 * Math.PI / sides
// Experimental equivalent depth of water caught in surface roughness.
const traceDepth = 10e-6

function polygonArea(radii: Float64Array) {
  return radii.reduce((sum, r, i) => sum + r * radii[(i + 1) % sides], 0) * Math.sin(sector) / 2
}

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
  const surge = new Float64Array(sides)
  const pileup = new Float64Array(sides)
  const peak = new Float64Array(sides)
  const outlines = new WeakMap<Release, Map<number, Float64Array>>()
  const waves = new WeakMap<Release, ReturnType<typeof createFilmWaves>>()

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
      const grain = sample.pinning ? outline(release, sample.pinnedRadius) : undefined
      const local = sample.rim
      const edge = local && grain?.map((value, i) => {
        const rim = local(value)
        surge[i] = rim.surge
        peak[i] = rim.peak
        return rim.radius
      })
      // Let the displaced water also feed neighbouring sectors.
      if (edge) {
        for (let i = 0; i < sides; i++) {
          pileup[i] = 0
          for (let j = -3; j <= 3; j++) pileup[i] += surge[(i + j + sides) % sides] * (4 - Math.abs(j)) / 16
        }
      }
      const edgeWeight = (r: number) => r ** 2
      let solve = waves.get(release)
      if (grain && !solve) {
        solve = createFilmWaves(release, sample.pinnedRadius, grain)
        waves.set(release, solve)
      }
      const wave = edge && solve?.(sample.waveAge, sample.sheet ** 2 * (sample.waveWeight ?? 1))
      // Account only for ground exposed after peak spread. Both polygons
      // use the nominal peak radius as their unit, independent of playback.
      const trace = edge && sample.progress === 1
        ? traceDepth * sample.pinnedRadius ** 2 * Math.max(0, polygonArea(peak) - polygonArea(edge)) : 0
      return { ...sample, edge, preservePole: true, edgeWeight, wave, trace }
    }
    if (sample !== 'Limestone') return { ...glassProfile(release, age, sample), edge: undefined, preservePole: false }
    const edge = outline(release, limestoneImpact(release).maxWidth / 2)
    const edgeWeight = (r: number, flattened: number) => flattened * r ** 4
    return { ...limestoneProfile(release, age), edge, preservePole: false, edgeWeight }
  }

  // Signed projections cancel overhangs. Their sum gives the contact
  // area, and weighting each by its mean elevation gives water volume.
  function measureFilm() {
    const indices = geometry.index!.array
    let area = 0
    let volume = 0
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2]
      const twiceArea = (points.getZ(b) - points.getZ(a)) * (points.getX(c) - points.getX(a))
        - (points.getX(b) - points.getX(a)) * (points.getZ(c) - points.getZ(a))
      area += twiceArea
      volume += twiceArea * (points.getY(a) + points.getY(b) + points.getY(c))
    }
    return { footprint: Math.sqrt(2 * area / Math.PI), volume: volume / 6 }
  }

  function sample(release: Release, age: number, surface: FilmSurface, retained: number) {
    const { horizontal, vertical, speed } = release.sample(release.contact)
    const shape = surfaceProfile(release, age, surface)
    const trace = 'trace' in shape ? shape.trace : 0
    retained -= trace
    const { footprint, profile, edge, preservePole } = shape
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
    const wave = 'wave' in shape && shape.wave
    let scale = retained / volume
    if (preservePole) scale *= sector / Math.sin(sector)
    for (let i = 0; i <= rings; i++) {
      // Let the centre round off as surface tension draws the rim inward.
      const radial = Math.sin(Math.PI / 2 * i / rings)
      const distortion = shape.edge ? shape.edgeWeight(radial, flattened) : 0
      const lip = 'lip' in shape && shape.lip ? shape.lip(radial) : 0
      for (let j = 0; j <= sides; j++) {
        const angle = 2 * Math.PI * j / sides
        const r = radius[i] * (edge ? 1 + distortion * (edge[j % sides] - 1) : 1)
        const x = -Math.cos(angle), z = Math.sin(angle)
        const depth = wave ? wave(radial * x, radial * z) + lip * pileup[j % sides] : 1
        points.setXYZ(i * (sides + 1) + j, r * x, elevation[i] * scale * depth, r * z)
      }
    }
    let measured = { footprint, volume: volume * scale * Math.sin(sector) / sector }
    height *= scale
    if (edge && retained > 0) {
      const correction = retained / measureFilm().volume
      height = 0
      for (let i = 0; i < points.count; i++) {
        points.setY(i, points.getY(i) * correction)
        if (points.getY(i) > height) {
          height = points.getY(i)
          crest = Math.hypot(points.getX(i), points.getZ(i))
        }
      }
      measured = measureFilm()
    }
    points.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    // The last ring touches the stone. Read four fixed world directions
    // from that ring so orbiting cannot change the measurements.
    const radii = typeof surface === 'string' ? undefined : [0, 1, 2, 3].map(quadrant => {
      const i = rings * (sides + 1) + quadrant * sides / 4
      return Math.hypot(points.getX(i), points.getZ(i))
    })
    return { width, height, crest, radii, compression: flattened, ...measured, trace,
      traceEdge: trace > 0 ? peak : undefined }
  }
  return { geometry, sample }
}
