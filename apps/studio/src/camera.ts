import { MathUtils, Vector3 } from 'three/webgpu'
import type { CameraPreset, Surface, createScene } from '@vismaya/monsoon'

export function setupCamera(canvas: HTMLCanvasElement, { camera, frame, landing }: ReturnType<typeof createScene>, redraw: () => void) {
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
    if (!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE'].includes(event.code)) return
    if (!keys.size) lastMove = performance.now()
    keys.add(event.code)
  })
  window.addEventListener('keyup', event => keys.delete(event.code))
  window.addEventListener('blur', () => keys.clear())

  function fly(now: number) {
    if (!keys.size) return
    const seconds = MathUtils.clamp((now - lastMove) / 1000, 0, 0.1)
    lastMove = now
    const axis = (positive: string, negative: string) => Number(keys.has(positive)) - Number(keys.has(negative))
    const move = new Vector3(axis('KeyD', 'KeyA'), 0, axis('KeyS', 'KeyW')).applyQuaternion(camera.quaternion)
    move.y += axis('KeyE', 'KeyQ')
    if (!seconds || !move.lengthSq()) return
    camera.position.addScaledVector(move.normalize(), 0.18 * seconds)
    if (preset) markPreset()
    redraw()
  }

  function resize() {
    if (preset) frame(preset, canvas.clientWidth, canvas.clientHeight)
    else {
      camera.aspect = canvas.clientWidth / canvas.clientHeight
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
    keys.clear()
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
    if (!flying) camera.position.copy(offset.applyQuaternion(camera.quaternion)).add(pivot)
    if (preset) markPreset()
    redraw()
  }

  for (const name of Object.keys(presets) as CameraPreset[]) {
    presets[name].addEventListener('click', () => select(name))
  }
  document.querySelector('nav')!.hidden = false
  select('Overview')
  return { resize, fly, setSurface(value: Surface) { surface = value } }
}
