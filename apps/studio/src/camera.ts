import { MathUtils, Vector3 } from 'three/webgpu'
import { prototypeRelease, type CameraPreset, type Surface, type Release, type createScene } from '@vismaya/monsoon'

const strafe = ['KeyD', 'KeyA']
const rise = ['KeyE', 'KeyQ']
const retreat = ['KeyS', 'KeyW']
const flightKeys = new Set([...strafe, ...rise, ...retreat])

export function setupCamera(
  canvas: HTMLCanvasElement,
  { camera, frame, fitFall, landing, dropCenter, sourceCenter, setLaboratory }: ReturnType<typeof createScene>,
  redraw: () => void,
) {
  camera.rotation.order = 'YXZ'
  const presets = {
    Overview: document.querySelector('#overview')!,
    Stone: document.querySelector('#stone-view')!,
    Puddle: document.querySelector('#puddle-view')!,
  }
  const inspection = document.querySelector<HTMLSelectElement>('#inspection')!
  const lab = document.querySelector<HTMLButtonElement>('#lab')!
  const ruler = document.querySelector<HTMLElement>('#scale')!
  lab.onclick = () => {
    const enabled = lab.ariaPressed !== 'true'
    lab.ariaPressed = String(enabled)
    setLaboratory(enabled)
    canvas.ariaLabel = enabled ? 'Stone and puddle in the laboratory' : 'Stone and puddle in daylight'
    redraw()
  }
  function updateScale() {
    ruler.hidden = true
    if (lab.ariaPressed !== 'true') return
    // A horizontal segment parallel to the sensor, at the depth of the drop.
    const depth = -camera.worldToLocal(dropCenter.clone()).z
    if (depth <= camera.near || depth >= camera.far) return
    const pxPerMm = canvas.clientHeight / (2000 * depth * Math.tan(MathUtils.degToRad(camera.getEffectiveFOV() / 2)))
    const mm = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5].find(length => length * pxPerMm <= 112)
    if (!mm) return
    ruler.style.width = `${mm * pxPerMm}px`
    ruler.textContent = `${mm} mm`
    ruler.hidden = false
  }
  let preset: CameraPreset | undefined
  let fitPath = true
  let trackingOffset: Vector3 | undefined
  let sourceView = false
  let surface: Surface = 'Stone'
  let release: Release = prototypeRelease
  let closeUp: Surface | undefined
  const orbit = document.querySelector<HTMLButtonElement>('#orbit')!
  const flight = document.querySelector<HTMLButtonElement>('#flight')!
  let flying = false
  const keys = new Set<string>()
  let lastMove = 0

  function orbitPivot() {
    return trackingOffset ? dropCenter : sourceView ? sourceCenter : landing[closeUp ?? surface]
  }

  function setMode(free: boolean) {
    if (flying && !free && !preset) {
      camera.lookAt(orbitPivot())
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
    if (event.target instanceof HTMLInputElement && event.target.type === 'number') return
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
    leavePreset()
    redraw()
  }

  const toolbar = document.querySelector('nav')!
  const inspector = document.querySelector('details')!
  const playback = document.querySelector('section')!
  let above = 1
  let below = 1
  function resize() {
    const half = canvas.clientHeight / 2
    above = Math.max(0.1, 1 - (inspection.getBoundingClientRect().bottom + 12) / half)
    below = Math.max(0.1, (playback.getBoundingClientRect().top - 8) / half - 1)
    inspector.style.maxHeight = `${playback.getBoundingClientRect().top - inspector.getBoundingClientRect().top - 8}px`
    if (preset) frame(preset, canvas.clientWidth, canvas.clientHeight, release, surface)
    else camera.aspect = canvas.clientWidth / canvas.clientHeight
    if (fitPath && (preset ? preset !== 'Overview' : !flying)) fitFall(closeUp ?? surface, above, below, release)
    camera.updateProjectionMatrix()
    redraw()
  }

  function markPreset(view?: CameraPreset) {
    preset = view
    inspection.value = view && !(view in presets) ? view : ''
    for (const [name, button] of Object.entries(presets)) {
      button.setAttribute('aria-pressed', String(view === name))
    }
  }

  function leavePreset() {
    if (preset) markPreset()
    // Orbit preserves the tracking distance. Manual flight detaches completely.
    if (flying) trackingOffset = undefined
    else trackingOffset?.copy(camera.position).sub(dropCenter)
  }

  function select(view: CameraPreset) {
    markPreset(view)
    sourceView = view === 'Source macro'
    closeUp = view === 'Stone' || view === 'Puddle' ? view : undefined
    fitPath = view in presets || view === 'Profile'
    resize()
    trackingOffset = view === 'Tracking' ? camera.position.clone().sub(dropCenter) : undefined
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
    const pivot = orbitPivot()
    // Keep the pivot at the same coordinates in the rotated camera.
    const offset = camera.position.clone().sub(pivot).applyQuaternion(camera.quaternion.clone().invert())
    camera.rotation.y -= dx * 0.005
    camera.rotation.x = MathUtils.clamp(camera.rotation.x - dy * 0.005, -Math.PI / 2, flying || sourceView ? Math.PI / 2 : 0)
    if (!flying) {
      camera.position.copy(offset.applyQuaternion(camera.quaternion)).add(pivot)
      if (fitPath) fitFall(closeUp ?? surface, above, below, release)
    }
    leavePreset()
    redraw()
  }

  inspection.onchange = () => select(inspection.value as CameraPreset)
  for (const name of Object.keys(presets) as (keyof typeof presets)[]) {
    presets[name].addEventListener('click', () => select(name))
  }
  toolbar.hidden = false
  select('Overview')
  function updateForSample(target: Surface, next: typeof release) {
    if (trackingOffset) camera.position.copy(dropCenter).add(trackingOffset)
    if (release === next && surface === target) return
    surface = target
    release = next
    resize()
  }
  function snapshot() {
    return {
      preset: preset ?? null, position: camera.position.toArray(), quaternion: camera.quaternion.toArray(),
      fov: camera.fov, zoom: camera.zoom, laboratory: lab.ariaPressed === 'true', flying,
      tracking: !!trackingOffset, sourceView, fitPath, closeUp: closeUp ?? null,
    }
  }

  function restore(view: ReturnType<typeof snapshot>) {
    drag = undefined
    setMode(view.flying)
    if (view.laboratory !== (lab.ariaPressed === 'true')) lab.click()
    markPreset(view.preset ?? undefined)
    closeUp = view.closeUp ?? undefined
    sourceView = view.sourceView
    fitPath = view.fitPath
    camera.position.fromArray(view.position)
    camera.quaternion.fromArray(view.quaternion)
    camera.zoom = view.zoom
    camera.updateProjectionMatrix()
    trackingOffset = view.tracking ? camera.position.clone().sub(dropCenter) : undefined
    redraw()
  }
  return { resize, fly, updateForSample, updateScale, snapshot, restore }
}
