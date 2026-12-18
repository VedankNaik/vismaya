import { contact, duration, type Surface } from '@vismaya/monsoon'

const stepRate = 120
const slowFactor = 16

export function setupPlayback(placeDrop: (surface: Surface, time: number) => void) {
  const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
  const play = button('play')
  const step = button('step')
  const slider = document.querySelector('input')!
  const state = document.querySelector('[aria-label="Drop state"]')!
  const clock = document.querySelector('output')!
  step.title = `Step forward (1/${stepRate} s)`
  button('slow').title = `Slow motion (1/${slowFactor} speed)`
  button('slow').textContent = `1/${slowFactor}×`
  let surface: Surface = 'Stone'
  let slow = false
  let time = 0
  let playing = false
  let previous: number | undefined

  function show(seconds: number, run = false) {
    const end = duration(surface)
    time = Math.min(seconds, end)
    playing = run && time < end
    if (!playing) previous = undefined
    const onStone = surface === 'Stone'
    placeDrop(surface, time)
    button('stone').setAttribute('aria-pressed', String(onStone))
    button('puddle').setAttribute('aria-pressed', String(!onStone))
    button('normal').setAttribute('aria-pressed', String(!slow))
    button('slow').setAttribute('aria-pressed', String(slow))
    play.title = playing ? 'Pause' : time === end ? 'Replay' : 'Play'
    play.setAttribute('aria-label', play.title)
    state.textContent = time >= contact ? `${surface} contact` : 'Airborne'
    clock.value = `${time.toFixed(3)} s`
    slider.max = String(end * stepRate)
    slider.valueAsNumber = Math.round(time * stepRate)
    step.disabled = time === end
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
  step.onclick = () => show((Math.floor(time * stepRate) + 1) / stepRate)
  play.onclick = () => show(time === duration(surface) ? 0 : time, !playing)
  show(0)
  document.querySelector('section')!.hidden = false

  return (now: number) => {
    if (!playing) return
    const delta = now - (previous ?? now)
    previous = now
    show(time + delta / 1000 / (slow ? slowFactor : 1), true)
  }
}
