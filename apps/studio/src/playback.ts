import { pendantRelease, prescribedRelease, prototypeRelease, duration, spreading,
  type createScene, type Surface, type Release, type Source, type Wetting } from '@vismaya/monsoon'

// Integer microseconds keep even the smallest step reversible across contact.
const perSecond = 1_000_000
function milliseconds(us: number) {
  return `${(us / 1000).toFixed(3)} ms`
}

function microlitres(volume: number) {
  return `${(volume * 1e9).toFixed(2)} µL`
}

export function setupPlayback(placeDrop: ReturnType<typeof createScene>['placeDrop']) {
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
    const end = Math.round(duration(surface, release) * perSecond)
    timeUs = Math.max(0, Math.min(us, end))
    playing = run && timeUs < end
    if (!playing) start = undefined
    const onStone = surface === 'Stone'
    const drop = placeDrop(surface, timeUs / perSecond, release, wetting.value as Wetting)
    gap.textContent = `${(drop.gap * 1000).toFixed(3)} mm`
    velocityLabel.textContent = timeUs >= contactUs ? 'Impact speed' : 'Speed'
    velocity.textContent = `${drop.speed.toFixed(4)} m/s`
    width.textContent = timeUs > contactUs ? '—' : `${(drop.width * 1000).toFixed(3)} mm`
    length.textContent = timeUs > contactUs ? '—' : `${(drop.height * 1000).toFixed(3)} mm`
    const { feed } = drop
    if (feed) {
      document.querySelector('#neck')!.textContent = feed.necking ? `${(feed.neck * 2000).toFixed(3)} mm` : '—'
      document.querySelector('#supplied')!.textContent = microlitres(feed.supplied)
      document.querySelector('#retained')!.textContent = microlitres(feed.retained)
      document.querySelector('#delivered')!.textContent = microlitres(feed.delivered)
    }
    const { deposit } = drop
    document.querySelector<HTMLElement>('#sample')!.hidden = surface !== 'Glass'
    if (surface === 'Glass') {
      const { maximum, peak } = spreading(release)
      const calibrated = wetting.value === 'OTS' && release.diameter === 0.0024 &&
        Math.abs(release.sample(release.contact).speed - 1.5) < 0.00005
      document.querySelector('#glass-validity')!.textContent = calibrated
        ? 'Calibrated width through 15 ms' : 'Experimental spread'
      document.querySelector('#maximum')!.textContent = `${(maximum * 1000).toFixed(3)} mm`
      document.querySelector('#time-to-max')!.textContent = milliseconds(peak * perSecond)
      document.querySelector('#liquid-width')!.textContent = deposit ? `${(deposit.width * 1000).toFixed(3)} mm` : '—'
      document.querySelector('#liquid-height')!.textContent = deposit ? `${(deposit.height * 1000).toFixed(3)} mm` : '—'
      document.querySelector('#footprint')!.textContent = deposit ? `${(deposit.footprint * 1000).toFixed(3)} mm` : '—'
      document.querySelector('#deposited')!.textContent = microlitres(deposit?.volume ?? 0)
    }
    airborne.textContent = !feed && !deposit && timeUs > contactUs ? '—' : microlitres(drop.volume)
    target.textContent = surface
    button('stone').setAttribute('aria-pressed', String(onStone))
    button('puddle').setAttribute('aria-pressed', String(surface === 'Puddle'))
    button('glass').setAttribute('aria-pressed', String(surface === 'Glass'))
    play.title = playing ? 'Pause' : timeUs === end ? 'Replay' : 'Play'
    play.setAttribute('aria-label', play.title)
    state.textContent = feed?.pendant ? feed.necking ? 'Necking' : 'Collecting'
      : timeUs >= contactUs ? `${surface} contact` : 'Airborne'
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
  button('reference-drop').onclick = () => {
    wetting.value = 'OTS'
    setRelease(prescribedRelease(0.0024, 0.118927))
  }
  wetting.onchange = () => show(timeUs)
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
  button('stone').onclick = () => { surface = 'Stone'; show(0) }
  button('puddle').onclick = () => { surface = 'Puddle'; show(0) }
  button('glass').onclick = () => { surface = 'Glass'; show(0) }
  speed.onchange = () => {
    if (!playing) return
    // Finish the old rate at the change, even between two rendered frames.
    const now = performance.now()
    start = { now, timeUs: sample(now), divisor: Number(speed.value) }
  }
  button('reset').onclick = () => {
    document.querySelector<HTMLFormElement>('#feed')!.reset()
    wetting.value = 'OTS'
    speed.selectedIndex = 0
    interval.selectedIndex = 0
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
  button('peak').onclick = () => show(contactUs + Math.round(spreading(release).peak * perSecond))
  button('detach').onclick = () => {
    if (release.formation) show(Math.round(release.formation.detach * perSecond))
  }
  back.onclick = () => show(timeUs - Number(interval.value))
  step.onclick = () => show(timeUs + Number(interval.value))
  play.onclick = () => show(step.disabled ? 0 : timeUs, !playing)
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
