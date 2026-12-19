import { contact, duration, type createScene, type Surface } from '@vismaya/monsoon'

// Integer microseconds keep even the smallest step reversible across contact.
const perSecond = 1_000_000
const contactUs = Math.round(contact * perSecond)
function milliseconds(us: number) {
  return `${(us / 1000).toFixed(3)} ms`
}

export function setupPlayback(placeDrop: ReturnType<typeof createScene>['placeDrop']) {
  const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
  const play = button('play')
  const step = button('step')
  const back = button('back')
  const interval = document.querySelector<HTMLSelectElement>('#interval')!
  const slider = document.querySelector('input')!
  const state = document.querySelector('[aria-label="Drop state"]')!
  const clock = document.querySelector('output')!
  const relative = document.querySelector<HTMLOutputElement>('#contact output')!
  const speed = document.querySelector<HTMLSelectElement>('#speed')!
  const diameter = document.querySelector('#diameter')!
  const gap = document.querySelector('#gap')!
  const velocity = document.querySelector('#velocity')!
  const velocityLabel = document.querySelector('#velocity-label')!
  const target = document.querySelector('#surface')!
  let surface: Surface = 'Stone'
  let timeUs = 0
  let playing = false
  let start: { now: number, timeUs: number, divisor: number } | undefined

  function sample(now: number) {
    if (!start) return timeUs
    return start.timeUs + Math.max(0, now - start.now) * 1000 / start.divisor
  }

  function show(us: number, run = false) {
    const end = Math.round(duration(surface) * perSecond)
    timeUs = Math.max(0, Math.min(us, end))
    playing = run && timeUs < end
    if (!playing) start = undefined
    const onStone = surface === 'Stone'
    const drop = placeDrop(surface, timeUs / perSecond)
    diameter.textContent = `${(drop.diameter * 1000).toFixed(1)} mm`
    gap.textContent = `${(drop.gap * 1000).toFixed(3)} mm`
    velocityLabel.textContent = timeUs >= contactUs ? 'Impact speed' : 'Speed'
    velocity.textContent = `${drop.speed.toFixed(4)} m/s`
    target.textContent = surface
    button('stone').setAttribute('aria-pressed', String(onStone))
    button('puddle').setAttribute('aria-pressed', String(!onStone))
    play.title = playing ? 'Pause' : timeUs === end ? 'Replay' : 'Play'
    play.setAttribute('aria-label', play.title)
    state.textContent = timeUs >= contactUs ? `${surface} contact` : 'Airborne'
    clock.value = milliseconds(timeUs)
    const offset = timeUs - contactUs
    relative.value = (offset < 0 ? '−' : offset > 0 ? '+' : '') + milliseconds(Math.abs(offset))
    slider.max = String(end)
    slider.valueAsNumber = timeUs
    slider.setAttribute('aria-valuetext', clock.value)
    step.disabled = timeUs === end
    back.disabled = timeUs === 0
  }

  button('stone').onclick = () => { surface = 'Stone'; show(0) }
  button('puddle').onclick = () => { surface = 'Puddle'; show(0) }
  speed.onchange = () => {
    if (!playing) return
    // Finish the old rate at the change, even between two rendered frames.
    const now = performance.now()
    start = { now, timeUs: sample(now), divisor: Number(speed.value) }
  }
  button('reset').onclick = () => {
    speed.selectedIndex = 0
    interval.selectedIndex = 0
    surface = 'Stone'
    show(0)
  }
  slider.oninput = () => show(slider.valueAsNumber)
  slider.onkeydown = event => {
    if (!event.key.startsWith('Arrow')) return
    event.preventDefault()
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowUp'
    show(timeUs + (forward ? 1 : -1) * Number(interval.value))
  }
  button('contact').onclick = () => show(contactUs)
  back.onclick = () => show(timeUs - Number(interval.value))
  step.onclick = () => show(timeUs + Number(interval.value))
  play.onclick = () => show(step.disabled ? 0 : timeUs, !playing)
  show(0)
  document.querySelector('section')!.hidden = false
  document.querySelector('details')!.hidden = false

  return (now: number) => {
    if (!playing) return
    // Round elapsed time once per sample, never accumulate rounded frame deltas.
    start ??= { now, timeUs, divisor: Number(speed.value) }
    show(Math.round(sample(now)), true)
  }
}
