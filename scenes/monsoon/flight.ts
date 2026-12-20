// SI units, fresh water at room temperature.
const density = 998
const tension = 0.0728
const viscosity = 0.001
const gravity = 9.81
const airDensity = 1.204
const airViscosity = 1.81e-5
const stepUs = 100
const flightLimitUs = 250_000
const step = stepUs / 1e6

// Schiller–Naumann drag on the equivalent sphere, still air, downward speed.
function dragAcceleration(speed: number, diameter: number) {
  if (!speed) return 0
  const re = airDensity * diameter * speed / airViscosity
  const coefficient = re <= 1000 ? 24 / re * (1 + 0.15 * re ** 0.687) : 0.44
  return 0.75 * airDensity * coefficient * speed ** 2 / (density * diameter)
}

export function prescribedRelease(diameter: number, height: number,
  { elongation = 0.05, initialSpeed = 0, drag = true } = {}) {
  const radius = diameter / 2
  const volume = Math.PI * diameter ** 3 / 6
  // Timusk (2–3), quadrupole mode. Start at maximum extension with zero shape velocity.
  const decay = 5 * viscosity / (density * radius ** 2)
  const omega = Math.sqrt(8 * tension / (density * radius ** 3) - decay ** 2)
  const period = 2 * Math.PI / omega
  function shape(time: number) {
    const phase = omega * time
    const scale = 1 + elongation * Math.exp(-decay * time) *
      (Math.cos(phase) + decay / omega * Math.sin(phase))
    return { vertical: radius * scale, horizontal: radius / Math.sqrt(scale) }
  }

  // Integrate once at 0.1 ms with midpoint acceleration. Partial steps use
  // the same parabola for contact, scrubbing and playback at any speed.
  const path: { distance: number, speed: number, acceleration: number }[] = []
  const initialRadius = shape(0).vertical
  function flight(t: number) {
    const index = Math.min(Math.floor(t / step), path.length - 1)
    const dt = t - index * step
    const start = path[index]
    const distance = start.distance + dt * (start.speed + dt * start.acceleration / 2)
    const axes = shape(t)
    const gap = height - distance + (initialRadius - axes.vertical)
    return { ...axes, distance, gap, speed: start.speed + dt * start.acceleration }
  }

  function accelerationAt(speed: number) {
    return gravity - (drag ? dragAcceleration(speed, diameter) : 0)
  }

  function firstContact() {
    let state = { speed: initialSpeed, distance: 0 }
    for (let end = stepUs; end <= flightLimitUs; end += stepUs) {
      const { speed, distance } = state
      const midSpeed = speed + step / 2 * accelerationAt(speed)
      path.push({ speed, distance, acceleration: accelerationAt(midSpeed) })
      const next = flight(end / 1e6)
      state = next
      // Ignore sub-picometre roundoff at an exact clock boundary.
      if (next.gap > 1e-12) continue
      let low = end - stepUs
      let high = end
      while (high - low > 1) {
        const mid = Math.floor((low + high) / 2)
        if (flight(mid / 1e6).gap > 1e-12) low = mid
        else high = mid
      }
      return high / 1e6
    }
    throw new RangeError(`No contact within the ${flightLimitUs / 1000} ms flight limit.`)
  }

  const contact = firstContact()
  function sample(time: number) {
    if (time < contact) return flight(time)
    return { ...flight(contact), gap: 0 }
  }
  return { diameter, height, volume, mass: volume * density, elongation, initialSpeed, initialRadius,
    drag, period, contact, sample }
}

export const prototypeRelease = prescribedRelease(0.008, 0.1103625, { elongation: 0, drag: false })
export type Release = ReturnType<typeof prescribedRelease>
