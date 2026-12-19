import { MathUtils, Vector3 } from 'three/webgpu'
import type { CameraPreset, Surface, createScene } from '@vismaya/monsoon'

const strafe = ['KeyD', 'KeyA']
const rise = ['KeyE', 'KeyQ']
const retreat = ['KeyS', 'KeyW']
const flightKeys = new Set([...strafe, ...rise, ...retreat])

export function setupCamera(
  canvas: HTMLCanvasElement,
  { camera, frame, fitFall, landing }: ReturnType<typeof createScene>,
  redraw: () => void,
) {
  camera.rotation.order = 'YXZ'
  const presets = {
    Overview: document.querySelector('#overview')!,
    Stone: document.querySelector('#stone-view')!,
    Puddle: document.querySelector('#puddle-view')!,
  }
  let preset: CameraPreset | undefined
  let surface: Surface = 'Stone'
  let closeUp: Surface | undefined
  const orbit = document.querySelector<HTMLButtonElement>('#orbit')!
  const flight = document.querySelector<HTMLButtonElement>('#flight')!
  let flying = false
  const keys = new Set<string>()
  let lastMove = 0

  function setMode(free: boolean) {
    if (flying && !free && !preset) {
      camera.lookAt(landing[closeUp ?? surface])
      redraw()
    }
    flying = free
    keys.clear()
    orbit.setAttribute('aria-pressed', String(!free))
    flight.setAttribute('aria-pressed', String(free))
    canvas.title = free ? flight.title : orbit.title
  }
  orbit.onclick = () => setMode(false)
  flight.onclick = () => setMode(true)
  setMode(false)

  window.addEventListener('keydown', event => {
    if (!flying || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
    if (!flightKeys.has(event.code)) return
    if (!keys.size) lastMove = performance.now()
    keys.add(event.code)
  })
  window.addEventListener('keyup', event => keys.delete(event.code))
  window.addEventListener('blur', () => keys.clear())

  function axis([positive, negative]: string[]) {
    return Number(keys.has(positive)) - Number(keys.has(negative))
  }

  function fly(now: number) {
    if (!keys.size) return
    const seconds = MathUtils.clamp((now - lastMove) / 1000, 0, 0.1)
    lastMove = now
    const move = new Vector3(axis(strafe), 0, axis(retreat)).applyQuaternion(camera.quaternion)
    move.y += axis(rise)
    if (!seconds || !move.lengthSq()) return
    camera.position.addScaledVector(move.normalize(), 0.18 * seconds)
    if (preset) markPreset()
    redraw()
  }

  const toolbar = document.querySelector('nav')!
  const playback = document.querySelector('section')!
  let above = 1
  let below = 1
  function resize() {
    const half = canvas.clientHeight / 2
    above = Math.max(0.1, 1 - (toolbar.getBoundingClientRect().bottom + 8) / half)
    below = Math.max(0.1, (playback.getBoundingClientRect().top - 8) / half - 1)
    if (preset) {
      frame(preset, canvas.clientWidth, canvas.clientHeight)
      if (closeUp) fitFall(closeUp, above, below)
    } else {
      camera.aspect = canvas.clientWidth / canvas.clientHeight
      if (!flying) fitFall(closeUp ?? surface, above, below)
      camera.updateProjectionMatrix()
    }
    redraw()
  }

  function markPreset(view?: CameraPreset) {
    preset = view
    for (const [name, button] of Object.entries(presets)) {
      button.setAttribute('aria-pressed', String(view === name))
    }
  }

  function select(view: CameraPreset) {
    markPreset(view)
    closeUp = view === 'Overview' ? undefined : view
    resize()
  }

  let drag: PointerEvent | undefined
  canvas.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return
    canvas.setPointerCapture(event.pointerId)
    drag = event
  }
  canvas.onlostpointercapture = () => { drag = undefined }
  canvas.onpointermove = event => {
    if (drag?.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.clientX
    const dy = event.clientY - drag.clientY
    drag = event
    if (!dx && !dy) return
    const pivot = landing[closeUp ?? surface]
    // In orbit, keep the landing point at the same coordinates in the rotated camera.
    const offset = camera.position.clone().sub(pivot).applyQuaternion(camera.quaternion.clone().invert())
    camera.rotation.y -= dx * 0.005
    camera.rotation.x = MathUtils.clamp(camera.rotation.x - dy * 0.005, -1.5, flying ? 1.5 : -0.08)
    if (!flying) {
      camera.position.copy(offset.applyQuaternion(camera.quaternion)).add(pivot)
      fitFall(closeUp ?? surface, above, below)
    }
    if (preset) markPreset()
    redraw()
  }

  for (const name of Object.keys(presets) as CameraPreset[]) {
    presets[name].addEventListener('click', () => select(name))
  }
  toolbar.hidden = false
  select('Overview')
  return { resize, fly, setSurface(value: Surface) { surface = value } }
}
