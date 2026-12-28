import { density, gravity, tension } from './flight'
import type { Release } from './formation'
import { initialSpread, smooth } from './spread'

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

// A ridge travels across the shallow layer. Adding its mirror keeps
// the slope zero on the axis as water converges and runs back out.
function ridge(r: number, centre: number, width: number) {
  return Math.exp(-(((r - centre) / width) ** 2)) + Math.exp(-(((r + centre) / width) ** 2))
}

export function stoneProfile(release: Release, age: number, coated: boolean) {
  const { maxWidth, timeToMax, recoilTime, lift, flight, landing, restitution } = stoneImpact(release)
  // On the coating, retrace the contact radius while the ridge travels
  // inward. Match the pole's speed scaled by restitution at lift-off.
  let shapeTime = age
  if (coated && age > timeToMax) {
    const remaining = Math.max(0, lift - age)
    const fraction = remaining / (lift - timeToMax)
    shapeTime = timeToMax * fraction ** 2 + restitution * remaining * (1 - fraction)
  }
  const airborne = coated && age >= lift && age < landing
  const gap = airborne ? gravity / 2 * (age - lift) * (landing - age) : 0
  let phase = age < timeToMax ? 'Spreading' : 'Recoiling'
  if (age >= lift) phase = coated ? 'Return' : 'Settling'
  if (airborne) phase = age < lift + flight / 2 ? 'Rising' : 'Falling'
  const spread = initialSpread(shapeTime, timeToMax, maxWidth)
  const elapsed = Math.max(0, age - timeToMax) / recoilTime
  const inward = smooth(elapsed)
  // The rough surface arrests the contact line. Most of the return
  // motion is liquid flowing inside that outline, not a moving base.
  const footprint = spread.diameter * (coated ? 1 : 1 - 0.09 * inward)
  const sheet = smooth((spread.progress - 0.12) / 0.44)
  const centre = coated ? 0.8 - 0.35 * inward : 0.8 * (1 - elapsed ** 1.3)
  const width = 0.17 + 0.2 * inward
  const strength = 1 - smooth((elapsed - 1) / 0.9)
  // Smaller waves trail the advancing rim and the returning crest.
  // Their slopes remain visible in reflection after the leading wave passes.
  const waveTime = (age - timeToMax) / recoilTime
  const ripples = 0.07 * (1 - smooth((waveTime - 0.5) / 1.9))
  function profile(r: number, cap: number) {
    // A finite slope at the wet edge replaces the vertical disc wall.
    const taper = 1 - Math.exp(-2.7 * (1 - r * r))
    const wake = ridge(r, 0.37 - waveTime, 0.11) - ridge(r, 0.53 - waveTime, 0.13)
    const film = taper * (0.48 + strength * ridge(r, centre, width) + ripples * wake)
    return (1 - sheet) * cap + sheet * film
  }
  // Blend in the grain as the sheet forms. Keep the dark stain inside
  // the contact line even where pinning draws the edge inward.
  const pinning = coated ? 0 : 0.6 * sheet
  const wetRadius = coated ? 0 : spread.diameter / 2 * (1 - 0.1 * pinning)
  return { footprint, profile, shapeTime, airborne, gap, phase, sheet, pinning, wetRadius, pinnedRadius: maxWidth / 2 }
}
