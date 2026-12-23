import { density, gravity, tension } from './flight'
import type { Release } from './formation'
import { spreading, type Wetting } from './glass'
import { smooth } from './spread'
import { Group, Mesh, SphereGeometry, type Material } from 'three/webgpu'

export const beadLimit = 8

// Quetzeri-Santiago et al. Fig. 1 constrains the outcome at one speed.
// Use a narrow diameter band and label the threshold and timing estimates.
export function glassBreakup(release: Release, wetting: Wetting, rough: boolean, age: number) {
  const { speed } = release.sample(release.contact)
  const { diameter, volume } = release
  const weber = density * speed ** 2 * diameter / tension
  const repellent = wetting === 'Glaco'
  const eligible = repellent && rough && diameter >= 0.002 && diameter <= 0.003
  const count = eligible && weber >= 120 ? Math.min(beadLimit, 3 + Math.floor((weber - 120) / 4)) : 0
  const outcome = count ? 'Ejection' : repellent && weber >= 60 ? 'Attached rim' : 'Deposition'
  const reference = repellent && diameter === 0.0024 && Math.abs(speed - 2.05) < 0.00005
  const { maxWidth, timeToMax } = spreading(release)
  let flying = 0
  let landed = 0
  let inFlight = 0
  let returned = 0
  let attached = 0
  const beads = []
  for (let i = 0; i < count; i++) {
    const separation = timeToMax * (0.78 + 0.03 * i)
    const t = age - separation
    const rise = speed * (0.053 + 0.006 * (i * 3 % 7))
    const duration = 2 * rise / gravity
    const elapsed = Math.max(0, Math.min(t, duration))
    const angle = 0.27 + i * 2.4 + 0.17 * Math.sin(i * 7)
    const radius = diameter * (0.071 + 0.006 * (i * 5 % 4))
    const water = 4 * Math.PI * radius ** 3 / 3
    const distance = maxWidth * 0.46 + speed * (0.12 + 0.017 * (i % 3)) * elapsed
    const gap = Math.max(0, elapsed * (rise - gravity * elapsed / 2))
    const forming = smooth(1 + t / (0.12 * timeToMax))
    if (!forming) continue
    if (t < 0) {
      attached += water * forming ** 3
    } else if (t < duration) {
      flying++
      inFlight += water
    } else {
      landed++
      returned += water
    }
    beads.push({ radius: radius * forming, gap, distance, angle, settle: smooth((t - duration) / 0.001) })
  }
  return { outcome, reference, flying, landed, inFlight, returned, attached, beads,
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
