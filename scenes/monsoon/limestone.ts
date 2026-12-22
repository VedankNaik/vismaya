import type { Release } from './formation'

// Lee, Figs. 10.3 and 11.1b. Scale the reference contact diameter with
// We^1/4 and the spreading time with diameter / speed for other releases.
export function limestoneImpact(release: Release) {
  const { diameter } = release
  const impact = release.sample(release.contact)
  // Match the inspector's speed precision at the reference condition.
  const reference = diameter === 0.002 && Math.abs(impact.speed - 1) < 0.00005
  const speed = reference ? 1 : impact.speed
  const ratio = diameter / 0.002
  const maxWidth = diameter * Math.max(1.25, 1.9 * (ratio * speed ** 2) ** 0.25)
  const timeToMax = Math.round(2800 * ratio / speed) / 1e6
  // A constant mean flux per wetted area fits the nearly linear part of
  // Fig. 10.7a. Scale depletion time by supplied volume / pinned area.
  const depletion = Math.round(8e6 * ratio ** 3 * (0.0038 / maxWidth) ** 2) / 1e6
  return { maxWidth, timeToMax, depletion, reference }
}

export function limestoneDeposit(release: Release, age: number) {
  const { timeToMax, depletion } = limestoneImpact(release)
  const fraction = Math.min(1, Math.max(0, (age - timeToMax) / (depletion - timeToMax)))
  const phase = age < timeToMax ? 'Spreading' : fraction === 1 ? 'Depleted'
    : age < timeToMax + release.period * 2 ? 'Recoil' : 'Uptake'
  const absorbed = release.volume * fraction
  return { phase, absorbed, retained: release.volume - absorbed, ejected: 0 }
}

// Move the thickened rim towards the axis over a capillary period.
// Blend to a rounded, pinned profile. The film normalizes its volume.
export function limestoneProfile(release: Release, age: number) {
  const { timeToMax, maxWidth } = limestoneImpact(release)
  const progress = Math.min(1, age / timeToMax)
  const footprint = maxWidth * Math.sqrt(progress * (2 - progress))
  const periodsAfterPeak = Math.max(0, age - timeToMax) / release.period
  const t = Math.min(1, periodsAfterPeak)
  const inward = t * t * (3 - 2 * t)
  const spread = progress * progress * (3 - 2 * progress)
  function profile(radius: number, cap: number) {
    const rim = Math.exp(-(((radius - 0.88 * (1 - inward)) / 0.15) ** 2))
    const sheet = (1 + 0.4 * rim) * Math.tanh(8 * cap)
    const rounded = cap ** 2 * (1 + 0.1 * rim * Math.max(0, 2 - periodsAfterPeak))
    return (1 - spread) * cap + spread * ((1 - inward) * sheet + inward * rounded)
  }
  return { footprint, profile }
}

// Sample the actual grain along the final contact circle. Smooth adjacent
// rays and normalize the polygon area to preserve the equivalent diameter.
export function pinnedEdge(sides: number, radius: number, grainAt: (x: number, z: number) => number) {
  const sector = 2 * Math.PI / sides
  const raw = Float64Array.from({ length: sides }, (_, i) => {
    const angle = i * sector
    const grain = grainAt(-radius * Math.cos(angle), radius * Math.sin(angle))
    return 1 + Math.max(-0.1, Math.min(0.1, 0.65 * (0.5 - grain)))
  })
  const edge = raw.map((value, i) =>
    (raw[(i + sides - 1) % sides] + 2 * value + raw[(i + 1) % sides]) / 4)
  const area = edge.reduce((sum, value, i) => sum + value * edge[(i + 1) % sides], 0) * Math.sin(sector) / 2
  return edge.map(value => value * Math.sqrt(Math.PI / area))
}
