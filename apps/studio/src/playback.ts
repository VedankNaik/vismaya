import { MathUtils } from 'three/webgpu'
import { stoneHeight } from './scene'

const stepRate = 120
const contact = 18 / stepRate
const seed = 1

export function setupPlayback(placeDrop: (x: number, height: number, z: number) => void) {
  const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
  const play = button('play')
  const step = button('step')
  const slider = document.querySelector('input')!
  const state = document.querySelector('[aria-label="Drop state"]')!
  const clock = document.querySelector('output')!
  // A fixed seed samples one landing distance for both sides of the shoreline.
  const offset = 0.045 + 0.012 * MathUtils.seededRandom(seed)
  let surface: 'Stone' | 'Puddle' = 'Stone'
  let slow = false
  let time = 0
  let playing = false
  let previous: number | undefined

  function show(seconds: number, run = false) {
    time = Math.min(seconds, contact)
    playing = run && time < contact
    if (!playing) previous = undefined
    const onStone = surface === 'Stone'
    // Free fall from rest. End exactly when the bottom of the drop touches.
    const gap = 0.5 * 9.81 * (contact ** 2 - time ** 2)
    placeDrop(onStone ? -offset : offset, gap + (onStone ? stoneHeight : 0), 0)
    button('stone').setAttribute('aria-pressed', String(onStone))
    button('puddle').setAttribute('aria-pressed', String(!onStone))
    button('normal').setAttribute('aria-pressed', String(!slow))
    button('slow').setAttribute('aria-pressed', String(slow))
    play.title = playing ? 'Pause' : time === contact ? 'Replay' : 'Play'
    play.setAttribute('aria-label', play.title)
    state.textContent = time === contact ? `${surface} contact` : 'Airborne'
    clock.value = `${time.toFixed(3)} s`
    slider.valueAsNumber = Math.round(time * stepRate)
    step.disabled = time === contact
  }

  button('stone').onclick = () => { surface = 'Stone'; show(0) }
  button('puddle').onclick = () => { surface = 'Puddle'; show(0) }
  button('normal').onclick = () => { slow = false; show(time, playing) }
  button('slow').onclick = () => { slow = true; show(time, playing) }
  button('reset').onclick = () => {
    slow = false
    surface = 'Stone'
    show(0)
  }
  slider.oninput = () => show(slider.valueAsNumber / stepRate)
  step.onclick = () => show(time + 1 / stepRate)
  play.onclick = () => show(time === contact ? 0 : time, !playing)
  show(0)
  document.querySelector('section')!.hidden = false

  return (now: number) => {
    if (!playing) return
    const delta = now - (previous ?? now)
    previous = now
    show(time + delta / (slow ? 16000 : 1000), true)
  }
}
