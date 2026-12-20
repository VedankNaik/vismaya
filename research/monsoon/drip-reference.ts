// Independent check of the 4.7 mm drip flight. Run from the repository root with Node.js 24:
//   node research/monsoon/drip-reference.ts
// Self-contained on purpose: it shares no code with scenes/monsoon/flight.ts.
// Fourth-order Runge–Kutta at 1 µs for the fall; the shape is the closed-form quadrupole mode.
// SI units, fresh water near 20 °C, still air.

const density = 998
const tension = 0.0728
const viscosity = 0.001
const gravity = 9.81
const airDensity = 1.204
const airViscosity = 1.81e-5
const dt = 1e-6

interface Release { name: string, diameter: number, height: number, speed: number, elongation: number, drag: boolean }
// What the Studio displays for each release. The speed is rounded to 0.0001 m/s and the contact
// time to the microsecond, so these are the values the comparison must reproduce.
interface Expected { contactMs: number, speed: number }

// Schiller–Naumann drag on the equivalent sphere, as a deceleration of the downward fall.
function dragDeceleration(v: number, diameter: number) {
  if (v <= 0) return 0
  const re = airDensity * diameter * v / airViscosity
  const cd = re <= 1000 ? 24 / re * (1 + 0.15 * re ** 0.687) : 0.44
  return 0.75 * airDensity * cd * v * v / (density * diameter)
}

function simulate({ diameter, height, speed, elongation, drag }: Release) {
  const radius = diameter / 2
  const decay = 5 * viscosity / (density * radius ** 2)
  const omega = Math.sqrt(8 * tension / (density * radius ** 3) - decay ** 2)
  const scale = (t: number) => 1 + elongation * Math.exp(-decay * t) *
    (Math.cos(omega * t) + decay / omega * Math.sin(omega * t))
  const lowerPole = (t: number) => radius * scale(t)
  const accel = (v: number) => gravity - (drag ? dragDeceleration(v, diameter) : 0)
  // Gap between the moving lower pole and the target. The pole starts radius*(1+elongation) below the centre.
  const gap = (t: number, x: number) => height - x + (lowerPole(0) - lowerPole(t))

  let t = 0, x = 0, v = speed
  for (let i = 0; i < 250_000; i++) {
    const k1x = v, k1v = accel(v)
    const k2x = v + dt / 2 * k1v, k2v = accel(v + dt / 2 * k1v)
    const k3x = v + dt / 2 * k2v, k3v = accel(v + dt / 2 * k2v)
    const k4x = v + dt * k3v, k4v = accel(v + dt * k3v)
    const nx = x + dt / 6 * (k1x + 2 * k2x + 2 * k3x + k4x)
    const nv = v + dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v)
    const g0 = gap(t, x), g1 = gap(t + dt, nx)
    if (g1 <= 0) {
      // Linear interpolation inside the final microsecond.
      const f = g0 / (g0 - g1)
      return { contact: t + f * dt, speed: v + f * (nv - v), period: 2 * Math.PI / omega }
    }
    t += dt; x = nx; v = nv
  }
  throw new RangeError('No contact within 250 ms')
}

const faucet = { diameter: 0.0047, height: 0.1103625, elongation: 0.05, drag: true }
const cases: { release: Release, expected: Expected }[] = [
  { release: { name: '4.7 mm, 0.35 m/s, 5%', ...faucet, speed: 0.35 }, expected: { contactMs: 118.911, speed: 1.5019 } },
  { release: { name: '4.7 mm from rest, 5%', ...faucet, speed: 0 }, expected: { contactMs: 150.414, speed: 1.4617 } },
  { release: { name: '4.7 mm from rest, 0%', ...faucet, speed: 0, elongation: 0 }, expected: { contactMs: 150.396, speed: 1.4615 } },
  { release: { name: '8 mm original, no drag', diameter: 0.008, height: 0.1103625, speed: 0, elongation: 0, drag: false },
    expected: { contactMs: 150.000, speed: 1.4715 } },
]

// Contact within 1 µs of the displayed microsecond. Speed within half a display digit, 0.00005 m/s
// (about 0.003%), because the Studio shows four decimals. Period to the 0.01 ms display.
const contactToleranceMs = 0.001
const speedTolerance = 0.00005
const periodMs = 29.63
let failed = false
console.log('case'.padEnd(26), 'contact ms', 'Studio', 'Δ µs', 'speed m/s', 'Studio', 'Δ m/s')
for (const { release, expected } of cases) {
  const result = simulate(release)
  const contactMs = result.contact * 1000
  const dContact = contactMs - expected.contactMs
  const dSpeed = result.speed - expected.speed
  const ok = Math.abs(dContact) <= contactToleranceMs && Math.abs(dSpeed) <= speedTolerance
  failed ||= !ok
  console.log(release.name.padEnd(26), contactMs.toFixed(4).padStart(10), expected.contactMs.toFixed(3).padStart(6),
    (dContact * 1000).toFixed(1).padStart(5), result.speed.toFixed(5).padStart(9), expected.speed.toFixed(4).padStart(6),
    dSpeed.toFixed(5).padStart(8), ok ? 'ok' : 'FAIL')
  if (release.elongation) {
    const periodOk = Math.abs(result.period * 1000 - periodMs) <= 0.005
    failed ||= !periodOk
    console.log(' '.repeat(26), `quadrupole period ${(result.period * 1000).toFixed(3)} ms against ${periodMs} ms`, periodOk ? 'ok' : 'FAIL')
  }
}
console.log('Analytical period against the ≈30 ms label read from Timusk Fig. 2: the 29.63 ms is a calculation, not a measurement.')
process.exit(failed ? 1 : 0)
