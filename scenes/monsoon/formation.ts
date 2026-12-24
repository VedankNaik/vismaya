import { density, gravity, prescribedRelease, tension } from './flight'

// Effective pinned footprints and vertical force fractions, not measured contact angles.
const edges = {
  Dispenser: { radius: 0.002, adhesion: 0.70 },
  Terracotta: { radius: 0.00155, adhesion: 0.62 },
}
export type Source = keyof typeof edges
export type Release = ReturnType<typeof prescribedRelease> & {
  formation?: ReturnType<typeof pendantRelease>['formation']
}
export type SourceSample = ReturnType<NonNullable<Release['formation']>['sample']>

// A spheroid cut by the neck plane. Solve for the depth h below that plane
// from the cap volume, with aspect ratio s. At zero neck this is the flight lens.
function bulb(volume: number, neck: number, s: number) {
  let low = 0
  let high = Math.cbrt(6 * volume * s ** 2 / Math.PI)
  for (let i = 0; i < 32; i++) {
    const h = (low + high) / 2
    if (Math.PI * h * (3 * neck ** 2 + (h / s) ** 2) / 6 < volume) low = h
    else high = h
  }
  const vertical = high ? (high ** 2 + (s * neck) ** 2) / (2 * high) : 0
  return { depth: high, vertical, horizontal: vertical / s }
}

export function pendantRelease(source: Source, rate: number) {
  if (!(rate >= 10e-9 && rate <= 100e-9)) throw new RangeError('Supply must be 10–100 µL/s.')
  const { radius, adhesion } = edges[source]
  const elevation = 0.120
  // Corrected Tate force balance followed by two inertial-capillary times.
  const critical = 2 * Math.PI * radius * tension * adhesion / (density * gravity)
  const thinning = 2 * Math.sqrt(density * radius ** 3 / tension)
  const detach = Math.ceil((critical / rate + thinning) * 1e6) / 1e6
  const onset = detach - thinning
  const bond = density * gravity * radius ** 2 / tension
  const elongation = 0.09 * bond

  function profile(time: number) {
    const supplied = rate * time
    const elapsed = Math.max(0, time - onset)
    const progress = Math.min(1, elapsed / thinning)
    const neck = radius * (1 - progress) ** (2 / 3)
    const length = 0.25 * radius * Math.min(1, time / onset) + gravity * elapsed ** 2 / 2
    // Integrate the bridge cross-section from rim to throat. Only the
    // remaining water can populate the truncated lower spheroid.
    const bridge = Math.PI * length * (radius ** 2 + 4 * neck ** 2) / 5
    const stretch = 1 + elongation * progress ** 2 * (3 - 2 * progress)
    const cap = bulb(supplied - bridge, neck, stretch ** 1.5)
    const bottom = length + cap.depth
    // First moment of the visible cap. A shallow cap's optical center can
    // be far above the edge, so track the liquid instead.
    const { depth: h, vertical: b } = cap
    const center = h ? length + h * (4 * b - h) / (12 * b - 4 * h) : 0
    return { ...cap, bottom, length, neck, supplied, bridge, center }
  }
  function pendantAt(time: number) {
    const cap = profile(time)
    const speed = (cap.center - profile(Math.max(0, time - 1e-6)).center) / 1e-6
    return { ...cap, gap: elevation - cap.bottom, speed }
  }
  const end = pendantAt(detach)
  const diameter = Math.cbrt(6 * (end.supplied - end.bridge) / Math.PI)
  const flight = prescribedRelease(diameter, end.gap, { elongation, initialSpeed: end.speed })
  const contact = Math.round((detach + flight.contact) * 1e6) / 1e6
  function sample(time: number, rebounding = false) {
    const pendant = time < detach ? pendantAt(time) : undefined
    const delivered = time >= contact && !rebounding
    // Retract to a rounded cap after pinch-off. Integral of (1-u)^p is
    // 1/(p+1), so shortening as p falls from 4 to 1 conserves the residue.
    const power = 4 - 3 * Math.min(1, Math.max(0, (time - detach) * 2 / thinning))
    const length = pendant?.length ?? end.length * (power + 1) / 5
    return { source, radius, pendant, length, power, neck: pendant?.neck ?? 0,
      necking: !!pendant && time >= onset,
      supplied: pendant?.supplied ?? end.supplied,
      retained: pendant?.supplied ?? end.bridge,
      airborne: !pendant && !delivered ? flight.volume : 0,
      delivered: delivered ? flight.volume : 0 }
  }
  const formation = { source, rate, elevation, detach, sample }
  return { ...flight, formation, contact,
    sample: (time: number) => flight.sample(time >= contact ? flight.contact : Math.max(0, time - detach)) }
}
