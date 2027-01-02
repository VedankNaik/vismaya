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
  const spreadScale = diameter * Math.min(2.25, Math.max(1.65, 0.72 * weber ** 0.25))
  const curvature = horizontal ** 2 / vertical
  // initialSpread gives radius² ≈ spreadScale² t / (2 timeToMax).
  // Match the descending ellipsoid's radius² ≈ 2 curvature U t.
  const timeToMax = tick(spreadScale ** 2 / (4 * curvature * speed))
  const recoilTime = 0.37 * period
  const lift = tick(timeToMax + recoilTime)
  // One illustrative bounce on the coating. Round the return to the
  // scene clock, then use the same interval for both roots of the arc.
  const restitution = Math.min(0.32, 1.5 * timeToMax / recoilTime)
  const flight = tick(2 * restitution * speed / gravity)
  return { spreadScale, timeToMax, recoilTime, lift, flight, landing: tick(lift + flight), restitution, equatorTime: vertical / speed }
}

// Mirror the ridge through the axis for a level tangent at the centre.
function ridge(r: number, centre: number, width: number) {
  return Math.exp(-(((r - centre) / width) ** 2)) + Math.exp(-(((r + centre) / width) ** 2))
}

export function stoneProfile(release: Release, age: number, coated: boolean) {
  const { spreadScale, timeToMax, recoilTime, lift, flight, landing, restitution, equatorTime } = stoneImpact(release)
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
  if (coated && age >= lift) phase = 'Return'
  if (airborne) phase = age < lift + flight / 2 ? 'Rising' : 'Falling'
  const spread = initialSpread(shapeTime, timeToMax, spreadScale)
  const waveTime = (age - timeToMax) / recoilTime
  const elapsed = Math.max(0, waveTime)
  const inward = smooth(elapsed)
  const sheet = smooth((spread.progress - 0.12) / 0.44)
  if (!coated) {
    // Retain the geometric first touch. Extra radial runout begins
    // only once the incoming body is feeding the sheet.
    const runout = 0.14 * smooth((spreadScale / release.diameter - 1.65) / 0.6)
    const diameter = spread.diameter * (1 + runout * smooth((spread.progress - 0.13) / 0.55))
    const pinning = 0.8 * sheet
    // Settling starts when even the longest hold has released.
    const delay = 0.84
    const slowReturn = 1.12
    const afterReturn = elapsed - delay - slowReturn
    if (afterReturn >= 0) phase = 'Settling'
    const settled = smooth(afterReturn / 1.4)
    const advance = 0.18 * smooth((spread.progress - 0.68) / 0.14)
    // The shorter runs against the grain hold longest. Scale delay
    // and return time by the same capillary interval as the free rim.
    function rim(edge: number) {
      const hold = smooth(0.5 - 7 * (edge - 1))
      const duration = 0.8 + (slowReturn - 0.8) * hold
      const q = Math.max(0, Math.min(1, (elapsed - delay * hold) / duration))
      // Retain the common approach until the skirt is fully fed.
      // Finish the local spread early with zero radial speed at pinning.
      const p = Math.min(1, spread.progress + advance * hold)
      const reach = advance ? Math.sqrt(p * (2 - p) / (spread.progress * (2 - spread.progress))) : 1
      const peak = 1 + pinning * (edge - 1)
      const radius = reach * peak * (1 - (0.12 - 0.05 * hold) * smooth(q))
      // Water piles up behind a retracting edge. Use the normalized
      // speed of its smooth return, zero at both ends of the motion.
      return { radius, peak, surge: 4 * q * (1 - q) }
    }
    const lip = (r: number) => elapsed ? 1.1 * ridge(r, 0.78, 0.095) : 0
    // Dissipate the reflected waves as the last pinned sectors return.
    const waveWeight = Math.exp(-1.4 * Math.max(0, elapsed - 1) ** 2)
    const wetRadius = diameter / 2 * (1 - 0.1 * pinning)
    // Time the skirt by the descent of the incoming equator. Smaller
    // drops reach it later as a fraction of the time to maximum spread.
    const fall = age / equatorTime
    const skirt = smooth((fall - 0.5) / 0.9)
    const feeding = smooth((fall - 0.9) / 1.4)
    const waves = smooth((spread.progress - 0.4) / 0.28)
    function profile(r: number, cap: number) {
      // Leave the incoming body above a thin layer feeding a rounded
      // leading rim. Its water joins the waves as spreading slows down.
      const taper = 1 - Math.exp(-3.4 * (1 - r * r))
      // Let the outer slope relax into the wet stone once the last
      // sectors have stopped. The shallow skirt meets the bed tangentially.
      if (waves === 1) return taper * (1 - settled) + (1 - r ** 5.25) ** 1.4 * settled
      const body = (1 - r ** (4 - 2 * feeding)) ** 3
      const layer = (0.15 + 0.15 * feeding * ridge(r, 0.86, 0.09)) * (1 - Math.exp(-5 * (1 - r * r)))
      return (1 - skirt) * cap + skirt * ((1 - waves) * (body + layer) + waves * taper)
    }
    return { footprint: diameter, profile, shapeTime, airborne, gap, phase, sheet: waves, pinning, wetRadius, rim, lip, waveWeight, settled,
      progress: spread.progress, pinnedRadius: spreadScale * (1 + runout) / 2, waveAge: Math.max(0, age - 0.48 * timeToMax) }
  }
  const centre = 0.8 - 0.35 * inward
  const width = 0.17 + 0.2 * inward
  const strength = 1 - smooth((elapsed - 1) / 0.9)
  // Smaller waves trail the advancing rim and the returning crest.
  // Their slopes remain visible in reflection after the leading wave passes.
  const ripples = 0.07 * (1 - smooth((waveTime - 0.5) / 1.9))
  function profile(r: number, cap: number) {
    // A finite slope at the wet edge replaces the vertical disc wall.
    const taper = 1 - Math.exp(-2.7 * (1 - r * r))
    const wake = ridge(r, 0.37 - waveTime, 0.11) - ridge(r, 0.53 - waveTime, 0.13)
    const film = taper * (0.48 + strength * ridge(r, centre, width) + ripples * wake)
    return (1 - sheet) * cap + sheet * film
  }
  return { footprint: spread.diameter, profile, shapeTime, airborne, gap, phase, sheet, progress: spread.progress,
    pinning: 0, wetRadius: 0, pinnedRadius: 0, waveAge: 0 }
}
