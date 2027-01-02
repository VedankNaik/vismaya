import { pendantRelease, prescribedRelease, prototypeRelease, duration, spreading, limestoneImpact,
  stoneImpact, type StoneSample, type createScene, type Surface, type Release, type Source, type Wetting } from '@vismaya/monsoon'
import { setupExperiments } from './experiment'
import type { setupCamera } from './camera'

// Integer microseconds keep even the smallest step reversible across contact.
const perSecond = 1_000_000
function milliseconds(us: number) {
  return `${(us / 1000).toFixed(3)} ms`
}

function microlitres(volume: number) {
  return `${(volume * 1e9).toFixed(2)} µL`
}

function preciseVolume(volume = 0) {
  const amount = volume * 1e9
  return amount > 0 && amount < 0.001 ? '<0.001 µL' : `${amount.toFixed(3)} µL`
}

function millimetres(length?: number) {
  return length === undefined ? '—' : `${(length * 1000).toFixed(3)} mm`
}

const surfaces = ['Stone', 'Puddle', 'Glass'] as const

export function setupPlayback(placeDrop: ReturnType<typeof createScene>['placeDrop'], camera: ReturnType<typeof setupCamera>) {
  const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
  const play = button('play')
  const step = button('step')
  const back = button('back')
  const interval = document.querySelector<HTMLSelectElement>('#interval')!
  const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!
  const state = document.querySelector('[aria-label="Drop state"]')!
  const clock = document.querySelector('output')!
  const relative = document.querySelector<HTMLOutputElement>('#contact output')!
  const speed = document.querySelector<HTMLSelectElement>('#speed')!
  const diameter = document.querySelector('#diameter')!
  const gap = document.querySelector('#gap')!
  const velocity = document.querySelector('#velocity')!
  const velocityLabel = document.querySelector('#velocity-label')!
  const width = document.querySelector('#width')!
  const length = document.querySelector('#length')!
  const airborne = document.querySelector('#airborne')!
  const target = document.querySelector('#surface')!
  const size = document.querySelector<HTMLInputElement>('#size')!
  const height = document.querySelector<HTMLInputElement>('#height')!
  const initialSpeed = document.querySelector<HTMLInputElement>('#initial-speed')!
  const elongation = document.querySelector<HTMLInputElement>('#elongation')!
  const drag = document.querySelector<HTMLInputElement>('#drag')!
  const source = document.querySelector<HTMLSelectElement>('#source')!
  const wetting = document.querySelector<HTMLSelectElement>('#wetting')!
  const finish = document.querySelector<HTMLSelectElement>('#finish')!
  const detail = document.querySelector<HTMLSelectElement>('#bead-detail')!
  const direction = document.querySelector<HTMLSelectElement>('#direction')!
  const stoneSample = document.querySelector<HTMLSelectElement>('#stone-sample')!
  const selectedStone = () => stoneSample.value as StoneSample
  const depth = document.querySelector<HTMLSelectElement>('#depth')!
  const refill = document.querySelector<HTMLInputElement>('#refill-enabled')!
  const stoneMeasurements = document.querySelector<HTMLElement>('[aria-label="Stone measurements"]')!
  const contactRadii = document.querySelector<HTMLElement>('[aria-label="Contact radii"]')!
  const surfaceWater = document.querySelector<HTMLElement>('[aria-label="Surface water"]')!
  const rate = document.querySelector<HTMLInputElement>('#rate')!
  const formationMeasurements = document.querySelector<HTMLElement>('[aria-label="Formation measurements"]')!
  let release: Release = prototypeRelease
  let prescribed = prototypeRelease
  let contactUs = 0
  let surface: Surface = 'Stone'
  let timeUs = 0
  let playing = false
  let start: { now: number, timeUs: number, divisor: number } | undefined

  function sample(now: number) {
    if (!start) return timeUs
    return start.timeUs + Math.max(0, now - start.now) * 1000 / start.divisor
  }

  function show(us: number, run = false) {
    const stone = selectedStone()
    const end = Math.round(duration(surface, release, stone) * perSecond)
    timeUs = Math.max(0, Math.min(us, end))
    playing = run && timeUs < end
    if (!playing) start = undefined
    depth.disabled = !refill.checked
    const drop = placeDrop(surface, timeUs / perSecond, release, {
      stone,
      wetting: wetting.value as Wetting, depth: refill.checked ? Number(depth.value) / 1000 : 0,
      rough: finish.value === '120 grit', reduced: detail.value === 'Reduced',
      direction: Number(direction.value) * Math.PI / 180,
    })
    gap.textContent = millimetres(drop.gap)
    velocityLabel.textContent = timeUs >= contactUs ? 'Impact speed' : 'Speed'
    velocity.textContent = `${drop.speed.toFixed(4)} m/s`
    const flying = timeUs <= contactUs || drop.response?.airborne
    width.textContent = flying ? millimetres(drop.width) : '—'
    length.textContent = flying ? millimetres(drop.height) : '—'
    const { feed } = drop
    if (feed) {
      document.querySelector('#neck')!.textContent = feed.necking ? `${(feed.neck * 2000).toFixed(3)} mm` : '—'
      document.querySelector('#supplied')!.textContent = microlitres(feed.supplied)
      document.querySelector('#retained')!.textContent = microlitres(feed.retained)
      document.querySelector('#delivered')!.textContent = microlitres(feed.delivered)
    }
    const { deposit, uptake, basin } = drop
    document.querySelector<HTMLElement>('#basin')!.hidden = surface !== 'Puddle'
    document.querySelector<HTMLElement>('[aria-label="Basin measurements"]')!.hidden = !basin
    document.querySelector('#basin-model')!.textContent = basin
      ? `${basin.reference ? 'Approximated' : 'Experimental'} · 12 mm crest · Fixed mean level · No jet or crown`
      : 'Original preview. Enable refill to compare depths.'
    if (basin) {
      document.querySelector('#cavity')!.textContent = millimetres(basin.cavity)
      document.querySelector('#lip')!.textContent = millimetres(basin.rim)
      document.querySelector('#rebound')!.textContent = millimetres(basin.rebound)
      document.querySelector('#refill')!.textContent = milliseconds(basin.refill * perSecond)
      document.querySelector('#crest')!.textContent = `${basin.speed12.toFixed(3)} m/s`
      document.querySelector('#crest-radius')!.textContent = millimetres(basin.crest)
      document.querySelector('#amplitude')!.textContent = millimetres(basin.amplitude)
      document.querySelector('#transfer')!.textContent = preciseVolume(basin.transfer)
    }
    const limestone = surface === 'Limestone'
    document.querySelector<HTMLElement>('#rock')!.hidden = surface !== 'Stone' && !limestone
    const modeled = limestone || (surface === 'Stone' && stone !== 'Stone')
    stoneMeasurements.hidden = button('stone-peak').hidden = !modeled
    const trace = deposit && 'trace' in deposit ? deposit.trace : 0
    surfaceWater.hidden = contactRadii.hidden = stone !== 'Natural' || !modeled
    if (!contactRadii.hidden) {
      document.querySelector('#mobile')!.textContent = preciseVolume(deposit?.volume)
      document.querySelector('#trace')!.textContent = preciseVolume(trace)
      const radii = deposit && 'radii' in deposit ? deposit.radii : undefined
      contactRadii.querySelectorAll('dd').forEach((dd, i) => {
        dd.textContent = millimetres(radii?.[i] ?? 0)
      })
    }
    document.querySelector('#stone-validity')!.textContent = stone === 'Natural'
      ? 'Experimental · Deposition assumed · Splash threshold unknown for this stone · 10 µm surface trace · No uptake'
      : stone === 'Repellent' ? 'Experimental · One bounce to the next contact · No residue'
      : !limestone ? 'Choose Savonnières for uptake with the current release.'
      : limestoneImpact(release).reference ? 'Lee, 2 mm at 1 m/s · Calibrated peak and pinning · Approximated early spread, height, recoil and uptake'
        : 'Experimental · Savonnières limestone only · No splash'
    if (modeled) {
      document.querySelector('#stone-phase')!.textContent = uptake?.phase ?? drop.response?.phase ?? '—'
      document.querySelector('#contact-width')!.textContent = millimetres(deposit?.volume ? deposit.footprint : 0)
      document.querySelector('#cap-height')!.textContent = millimetres(deposit?.height)
      document.querySelector('#on-stone')!.textContent = preciseVolume((deposit?.volume ?? 0) + trace)
      document.querySelector('#absorbed')!.textContent = preciseVolume(uptake?.absorbed)
      document.querySelector('#ejected')!.textContent = preciseVolume(uptake?.ejected)
    }
    document.querySelector<HTMLElement>('#sample')!.hidden = surface !== 'Glass'
    if (drop.breakup) {
      const { outcome, reference: matched, flying, landed, inFlight, returned, attached } = drop.breakup
      document.querySelector('#outcome')!.textContent = outcome
      document.querySelector('#flying')!.textContent = String(flying)
      document.querySelector('#lowest')!.textContent = millimetres(drop.breakup.lowest)
      document.querySelector('#landed')!.textContent = String(landed)
      document.querySelector('#in-flight')!.textContent = preciseVolume(inFlight)
      document.querySelector('#returned')!.textContent = preciseVolume(returned)
      const { maxWidth, timeToMax, reference } = spreading(release)
      const calibrated = finish.value === 'Smooth' && wetting.value === 'OTS' && reference && timeUs - contactUs <= 15_000
      document.querySelector('#glass-validity')!.textContent = calibrated
        ? 'Calibrated width through +15 ms · Approximated height'
        : matched ? 'Calibrated splash/no splash · Experimental shape and timing' : 'Experimental width and outcome · Approximated height'
      document.querySelector('#maximum')!.textContent = millimetres(maxWidth)
      document.querySelector('#time-to-max')!.textContent = milliseconds(timeToMax * perSecond)
      document.querySelector('#liquid-width')!.textContent = millimetres(deposit?.width)
      document.querySelector('#liquid-height')!.textContent = millimetres(deposit?.height)
      document.querySelector('#footprint')!.textContent = millimetres(deposit?.footprint)
      const onGlass = (deposit?.volume ?? 0) + returned + attached
      document.querySelector('#deposited')!.textContent = onGlass >= 1e-9 ? microlitres(onGlass) : preciseVolume(onGlass)
    }
    airborne.textContent = !feed && !deposit && !basin && !flying ? '—' : microlitres(drop.volume)
    target.textContent = surface
    for (const name of surfaces) button(name.toLowerCase()).ariaPressed = String((limestone ? 'Stone' : surface) === name)
    play.title = playing ? 'Pause' : timeUs === end ? 'Replay' : 'Play'
    play.setAttribute('aria-label', play.title)
    state.textContent = feed?.pendant ? feed.necking ? 'Necking' : 'Collecting'
      : timeUs >= contactUs && !drop.response?.airborne ? `${surface} contact` : 'Airborne'
    clock.value = milliseconds(timeUs)
    const offset = timeUs - contactUs
    relative.value = (offset < 0 ? '−' : offset > 0 ? '+' : '') + milliseconds(Math.abs(offset))
    slider.max = String(end)
    slider.valueAsNumber = timeUs
    slider.setAttribute('aria-valuetext', clock.value)
    step.disabled = timeUs === end
    back.disabled = timeUs === 0
  }

  function setRelease(next: typeof release) {
    release = next
    contactUs = Math.round(release.contact * perSecond)
    const { formation } = release
    formationMeasurements.hidden = button('detach').hidden = button('cancel-feed').hidden = !formation
    document.querySelector('#volume-label')!.textContent = formation ? 'Release volume' : 'Initial volume'
    document.querySelector('#mass-label')!.textContent = formation ? 'Release mass' : 'Initial mass'
    if (formation) {
      document.querySelector('#formation-model')!.textContent = formation.source === 'Dispenser' ? 'Approximated' : 'Experimental'
      document.querySelector('#active-feed')!.textContent = `${formation.source} ${Math.round(formation.rate * 1e9)} µL/s`
      document.querySelector('#detach-time')!.textContent = milliseconds(formation.detach * perSecond)
    } else {
      prescribed = release
      size.value = (release.diameter * 1000).toFixed(1)
      height.value = String(Number((release.height * 1000).toFixed(4)))
      initialSpeed.valueAsNumber = release.initialSpeed
      elongation.value = (release.elongation * 100).toFixed(1)
      drag.checked = release.drag
    }
    diameter.textContent = `${(release.diameter * 1000).toFixed(formation ? 3 : 1)} mm`
    document.querySelector('#period')!.textContent = release.elongation ? `${(release.period * 1000).toFixed(2)} ms` : '—'
    document.querySelector('#volume')!.textContent = `${(release.volume * 1e9).toFixed(2)} µL`
    document.querySelector('#mass')!.textContent = `${(release.mass * 1e6).toFixed(2)} mg`
    const measuredSize = release.diameter >= 0.0043 - 1e-9 && release.diameter <= 0.0051 + 1e-9
    document.querySelector('#validity')!.textContent = measuredSize && release.drag ? 'Approximated' : 'Experimental'
    document.querySelector('#range')!.textContent = measuredSize ? 'Within measured diameter range' : 'Experimental diameter'
    // Timusk, Fig. 2: about 30 ms. Compare periods only for matching inputs.
    const comparable = release.drag && measuredSize &&
      release.initialSpeed >= 0.3 - 1e-9 && release.initialSpeed <= 0.4 + 1e-9 && Math.abs(release.elongation - 0.05) < 1e-9
    // At rest with no stretch there is neither an incoming speed nor an oscillation to compare.
    const unavailable = release.initialSpeed === 0 && release.elongation === 0
    document.querySelector('#comparison-label')!.textContent = unavailable ? 'Faucet comparison unavailable' : 'Faucet comparison'
    document.querySelector('#comparison')!.textContent = unavailable ? '—' : comparable ? 'Comparable inputs' : 'Outside comparison'
    document.querySelector('#reference')!.textContent = comparable ? `${(release.period * 1000).toFixed(2)} vs ≈30 ms` : 'Unavailable'
    show(0)
    document.querySelector('details')!.scrollTop = 0
  }
  button('drip').onclick = () => setRelease(prescribedRelease(0.0047, prototypeRelease.height))
  button('prototype').onclick = () => setRelease(prototypeRelease)
  button('lee').onclick = () => {
    stoneSample.value = surface = 'Limestone'
    setRelease(prescribedRelease(0.002, 0.0522115))
  }
  button('stone-peak').onclick = () => {
    const impact = surface === 'Limestone' ? limestoneImpact(release) : stoneImpact(release)
    show(contactUs + Math.round(impact.timeToMax * perSecond))
  }
  stoneSample.onchange = () => button('stone').click()
  button('reference-drop').onclick = () => {
    finish.value = 'Smooth'
    wetting.value = 'OTS'
    setRelease(prescribedRelease(0.0024, 0.118927))
  }
  button('breakup').onclick = () => {
    finish.value = '120 grit'
    wetting.value = 'Glaco'
    setRelease(prescribedRelease(0.0024, 0.2278866))
  }
  direction.onchange = detail.onchange = wetting.onchange = finish.onchange = () => show(timeUs)
  refill.onchange = depth.onchange = () => show(0)
  button('cancel-feed').onclick = () => setRelease(prescribed)
  document.querySelector<HTMLFormElement>('#feed')!.onsubmit = event => {
    event.preventDefault()
    setRelease(pendantRelease(source.value as Source, rate.valueAsNumber / 1e9))
  }
  document.querySelector<HTMLFormElement>('form[aria-label="Prescribed release"]')!.onsubmit = event => {
    event.preventDefault()
    setRelease(prescribedRelease(size.valueAsNumber / 1000, height.valueAsNumber / 1000, {
      initialSpeed: initialSpeed.valueAsNumber, elongation: elongation.valueAsNumber / 100, drag: drag.checked,
    }))
  }
  for (const name of surfaces) {
    button(name.toLowerCase()).onclick = () => {
      surface = name === 'Stone' && stoneSample.value === 'Limestone' ? 'Limestone' : name
      show(0)
    }
  }
  speed.onchange = () => {
    if (!playing) return
    // Finish the old rate at the change, even between two rendered frames.
    const now = performance.now()
    start = { now, timeUs: sample(now), divisor: Number(speed.value) }
  }
  button('reset').onclick = () => {
    document.querySelector<HTMLFormElement>('#feed')!.reset()
    detail.value = 'Full'
    direction.value = '0'
    finish.value = 'Smooth'
    wetting.value = 'OTS'
    speed.selectedIndex = 0
    interval.selectedIndex = 0
    depth.value = '3'
    refill.checked = false
    stoneSample.value = 'Natural'
    surface = 'Stone'
    setRelease(prototypeRelease)
  }
  slider.oninput = () => show(slider.valueAsNumber)
  slider.onkeydown = event => {
    if (!event.key.startsWith('Arrow')) return
    event.preventDefault()
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowUp'
    show(timeUs + (forward ? 1 : -1) * Number(interval.value))
  }
  button('contact').onclick = () => show(contactUs)
  button('peak').onclick = () => show(contactUs + Math.round(spreading(release).timeToMax * perSecond))
  button('detach').onclick = () => {
    if (release.formation) show(Math.round(release.formation.detach * perSecond))
  }
  back.onclick = () => show(timeUs - Number(interval.value))
  step.onclick = () => show(timeUs + Number(interval.value))
  play.onclick = () => show(step.disabled ? 0 : timeUs, !playing)
  setupExperiments(() => ({
    surface, timeUs, stepUs: Number(interval.value), speedDivisor: Number(speed.value),
    camera: camera.snapshot(), profile: detail.value === 'Reduced' ? 'Reduced' : 'Full',
    material: { wetting: wetting.value as Wetting, finish: finish.value, direction: Number(direction.value),
      refill: refill.checked, depthMm: Number(depth.value), stone: selectedStone() },
    release: { diameter: prescribed.diameter, height: prescribed.height, initialSpeed: prescribed.initialSpeed,
      elongation: prescribed.elongation, drag: prescribed.drag },
    feed: release.formation ? { source: release.formation.source, rate: release.formation.rate } : null,
  }), (data, fall, active) => {
    surface = data.surface
    const material = data.material
    wetting.value = material.wetting
    finish.value = material.finish
    direction.value = String(material.direction)
    stoneSample.value = material.stone
    refill.checked = material.refill
    depth.value = String(material.depthMm)
    detail.value = data.profile
    interval.value = String(data.stepUs)
    speed.value = String(data.speedDivisor)
    setRelease(fall)
    if (data.feed) {
      source.value = data.feed.source
      rate.valueAsNumber = Math.round(data.feed.rate * 1e9)
      setRelease(active)
    }
    show(data.timeUs)
    camera.restore(data.camera)
  })
  setRelease(prototypeRelease)
  document.querySelector('section')!.hidden = false
  document.querySelector('details')!.hidden = false

  return (now: number) => {
    if (!playing) return
    // Round elapsed time once per sample, never accumulate rounded frame deltas.
    start ??= { now, timeUs, divisor: Number(speed.value) }
    show(Math.round(sample(now)), true)
  }
}
