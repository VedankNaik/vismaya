import { density, gravity, tension } from './flight'
import type { Release } from './formation'
import { dampedReturn, initialSpread, smooth } from './spread'

export const stoneSamples = ['Natural', 'Repellent', 'Stone', 'Limestone'] as const
export type StoneSample = typeof stoneSamples[number]

function tick(seconds: number) {
  return Math.round(seconds * 1e6) / 1e6
}

// Experimental stone response. The local curvature sets the first contact
// circle. The peak and damping are visual estimates, see research/monsoon/stone.md.
export function stoneImpact(release: Release) {
  const { diameter, period } = release
  const { speed, horizontal, vertical } = release.sample(release.contact)
  const weber = density * speed ** 2 * diameter / tension
  const maxWidth = diameter * Math.min(2.25, Math.max(1.65, 0.72 * weber ** 0.25))
  const curvature = horizontal ** 2 / vertical
  // initialSpread gives radius² ≈ maxWidth² t / (2 timeToMax).
  // Match the descending ellipsoid's radius² ≈ 2 curvature U t.
  const timeToMax = tick(maxWidth ** 2 / (4 * curvature * speed))
  const recoilTime = 0.37 * period
  const lift = tick(timeToMax + recoilTime)
  // One illustrative bounce on the coating. Round the return to the
  // scene clock, then use the same interval for both roots of the arc.
  const restitution = Math.min(0.32, 1.5 * timeToMax / recoilTime)
  const flight = tick(2 * restitution * speed / gravity)
  return { maxWidth, timeToMax, recoilTime, lift, flight, landing: tick(lift + flight), restitution }
}

export function stoneProfile(release: Release, age: number, coated: boolean) {
  const { maxWidth, timeToMax, recoilTime, lift, flight, landing, restitution } = stoneImpact(release)
  // Retrace the compression shapes on the coating. Match the incident
  // pole's speed scaled by restitution as the contact line closes.
  let shapeTime = age
  if (coated && age > timeToMax) {
    const remaining = Math.max(0, lift - age)
    const fraction = remaining / (lift - timeToMax)
    shapeTime = timeToMax * fraction ** 2 + restitution * remaining * (1 - fraction)
  }
  const airborne = coated && age >= lift && age < landing
  const gap = airborne ? gravity / 2 * (age - lift) * (landing - age) : 0
  let phase = age < timeToMax ? 'Spreading' : 'Recoiling'
  if (age >= lift) phase = coated ? 'Return' : 'Oscillating'
  if (airborne) phase = age < lift + flight / 2 ? 'Rising' : 'Falling'
  const spread = initialSpread(shapeTime, timeToMax, maxWidth)
  const elapsed = Math.max(0, shapeTime - timeToMax) / recoilTime
  const rest = 1.45 * release.diameter
  const footprint = elapsed ? rest + (maxWidth - rest) * dampedReturn(elapsed, 0.85) : spread.diameter
  const rim = smooth((spread.progress - 0.2) / 0.7) * (1 - smooth(elapsed))
  function profile(r: number, cap: number) {
    const edge = Math.exp(-(((r - 0.90) / 0.085) ** 2))
    const sheet = (0.55 + 0.55 * edge) * Math.tanh(4 * cap)
    return (1 - rim) * cap + rim * sheet
  }
  return { footprint, profile, shapeTime, airborne, gap, phase, wetRadius: coated ? 0 : spread.diameter / 2 }
}
