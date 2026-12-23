import { gravity } from './flight'
import type { Release } from './formation'
import { spreading, type Wetting } from './glass'
import { smooth } from './spread'
import { Group, Mesh, SphereGeometry, type Material } from 'three/webgpu'

export const beadLimit = 8

type Rim = { height: number, crest: number }
const launches = new WeakMap<Release, Rim[]>()

// Quetzeri-Santiago et al. Fig. 1 constrains the outcome at one speed.
// Use a narrow diameter band and label the threshold and timing estimates.
export function glassBreakup(release: Release, wetting: Wetting, rough: boolean, age: number,
  direction: number, rimAt: (time: number, volume: number) => Rim) {
  const { speed, weber, timeToMax } = spreading(release)
  const { diameter, volume } = release
  const repellent = wetting === 'Glaco'
  const eligible = repellent && rough && diameter >= 0.002 && diameter <= 0.003
  const count = eligible && weber >= 120 ? Math.min(beadLimit, 3 + Math.floor((weber - 120) / 4)) : 0
  const outcome = count ? 'Ejection' : repellent && weber >= 60 ? 'Attached rim' : 'Deposition'
  const reference = repellent && diameter === 0.0024 && Math.abs(speed - 2.05) < 0.00005
  const pinch = (i: number) => timeToMax * (0.78 + 0.03 * i)
  const size = (i: number) => diameter * (0.071 + 0.006 * (i * 5 % 4))
  const growth = (t: number) => smooth(1 + t / (0.12 * timeToMax))
  const sphere = (radius: number) => 4 * Math.PI * radius ** 3 / 3
  // Cache each point of departure from the volume-corrected film once.
  let rims = launches.get(release)
  if (count && !rims) {
    rims = Array.from({ length: count }, (_, i) => {
      let retained = volume
      for (let j = 0; j < count; j++) retained -= sphere(size(j) * growth(pinch(i) - pinch(j)))
      return rimAt(pinch(i), retained)
    })
    launches.set(release, rims)
  }
  let flying = 0
  let landed = 0
  let inFlight = 0
  let returned = 0
  let attached = 0
  let lowest = Infinity
  const beads = []
  for (let i = 0; i < count; i++) {
    const t = age - pinch(i)
    const forming = growth(t)
    if (!forming) continue
    const { height, crest } = rims![i]
    const rise = speed * (0.053 + 0.006 * (i * 3 % 7))
    const duration = (rise + Math.sqrt(rise ** 2 + 2 * gravity * height)) / gravity
    const elapsed = Math.max(0, Math.min(t, duration))
    const angle = 0.27 + i * 2.4 + 0.17 * Math.sin(i * 7) + direction
    const radius = size(i)
    const water = sphere(radius)
    const distance = crest + speed * (0.12 + 0.017 * (i % 3)) * elapsed
    const gap = Math.max(0, height * forming + elapsed * (rise - gravity * elapsed / 2))
    if (t < 0) {
      attached += water * forming ** 3
    } else if (t < duration) {
      flying++
      lowest = Math.min(lowest, gap)
      inFlight += water
    } else {
      landed++
      returned += water
    }
    beads.push({ radius: radius * forming, gap, distance, angle, settle: smooth((t - duration) / 0.001) })
  }
  return { outcome, reference, flying, landed, inFlight, returned, attached, beads, lowest: flying ? lowest : undefined,
    parent: volume - returned - inFlight - attached }
}

export function createBeads(material: Material) {
  const group = new Group()
  const full = new SphereGeometry(1, 32, 20)
  const reduced = new SphereGeometry(1, 12, 8)
  const meshes = Array.from({ length: beadLimit }, () => new Mesh(full, material))
  group.add(...meshes)
  function update(state: ReturnType<typeof glassBreakup> | undefined, lowDetail: boolean) {
    meshes.forEach((mesh, i) => {
      const bead = state?.beads[i]
      mesh.visible = !!bead
      if (!bead) return
      mesh.geometry = lowDetail ? reduced : full
      const { radius, gap, distance, angle, settle } = bead
      // The slide clips the lower cap. Expand the base to keep the
      // visible spherical segment at the original volume during settling.
      const q = 1 - settle
      const width = radius * Math.sqrt(4 / ((1 + q) ** 2 * (2 - q)))
      mesh.scale.set(width, radius, width)
      mesh.position.set(distance * Math.cos(angle), gap + q * radius, distance * Math.sin(angle))
    })
  }
  return { group, update }
}
