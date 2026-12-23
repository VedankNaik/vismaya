import { density, tension } from './flight'
import type { Release } from './formation'
import { initialSpread, smooth } from './spread'

export type Wetting = 'OTS' | 'Hydrophilic' | 'Glaco'

// Gorin et al., Fig. 4b, smooth OTS glass. See research/monsoon/glass.md
// for the fit and its limits. All times are relative to first contact.
function impactParameters(release: Release) {
  const { diameter } = release
  const { speed } = release.sample(release.contact)
  const weber = density * speed ** 2 * diameter / tension
  const restWidth = Math.cbrt(2) * diameter // equal-volume hemisphere
  const maxWidth = Math.max(restWidth, 0.96 * diameter * weber ** 0.25)
  const timeToMax = Math.round(0.75 * maxWidth / speed * 1e6) / 1e6
  const recoilTime = 0.9 * Math.sqrt(density * diameter ** 3 / tension)
  const reference = diameter === 0.0024 && Math.abs(speed - 1.5) < 0.00005
  return { maxWidth, timeToMax, restWidth, recoilTime, reference, speed, weber }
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

export function glassProfile(release: Release, age: number, wetting: Wetting) {
  const { maxWidth, timeToMax, restWidth, recoilTime } = spreading(release)
  const { progress, diameter } = initialSpread(age, timeToMax, maxWidth)
  const raised = wetting === 'Glaco' && spreading(release).weber >= 60
  const elapsed = Math.max(0, age - timeToMax) / recoilTime
  // Damped capillary return with zero radial velocity at maximum width.
  const phase = Math.PI * elapsed
  const decay = 1.8
  const remaining = Math.exp(-decay * elapsed) * (Math.cos(phase) + decay / Math.PI * Math.sin(phase))
  const footprint = age >= timeToMax && wetting !== 'Hydrophilic'
    ? restWidth + (maxWidth - restWidth) * remaining : diameter
  const rim = smooth(progress / 0.8) * (1 - smooth(elapsed / 0.6))
  function profile(r: number, cap: number) {
    const edge = Math.exp(-(((r - 0.91) / 0.085) ** 2))
    const sheet = (0.5 + (raised ? 2.4 : 1.1) * edge) * Math.tanh(5 * cap)
    return (1 - rim) * cap + rim * sheet
  }
  return { footprint, profile }
}
