import { WebGPUBackend, WebGPURenderer, UnsignedByteType } from 'three/webgpu'
import { setupPlayback } from './playback'
import { setupCamera } from './camera'
import { createScene } from '@vismaya/monsoon'

async function start() {
  const canvas = document.querySelector('canvas')!
  const renderer = new WebGPURenderer({ canvas, outputBufferType: UnsignedByteType })
  await renderer.init()
  document.querySelector('#backend')!.textContent =
    renderer.backend instanceof WebGPUBackend ? 'WebGPU' : 'WebGL 2'

  const monsoon = createScene()
  let dirty = true
  const controls = setupCamera(canvas, monsoon, () => { dirty = true })
  const advance = setupPlayback((surface, time, release, ...settings) => {
    const measurements = monsoon.placeDrop(surface, time, release, ...settings)
    controls.updateForSample(surface, release)
    dirty = true
    return measurements
  }, controls)
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    dirty = true
    renderer.setSize(width, height, false)
    controls.resize()
    document.querySelector('#resolution')!.textContent = `${canvas.width} × ${canvas.height}`
  }
  resize()
  new ResizeObserver(resize).observe(canvas)

  const timing = document.querySelector('#timing')!
  let warmup = 5
  let lastFrame = 0
  let elapsed = 0
  let frames = 0
  renderer.setAnimationLoop(now => {
    advance(now)
    controls.fly(now)
    // Measure one warm-up sample, then only draw when the view changes.
    if (!dirty && timing.textContent) {
      lastFrame = 0
      return
    }
    renderer.render(monsoon.scene, monsoon.camera)
    controls.updateScale()
    dirty = false
    if (warmup > 0) {
      warmup--
      return
    }
    if (lastFrame) {
      frames++
      elapsed += now - lastFrame
      if (elapsed >= 500 && frames >= 5) {
        timing.textContent = `${(elapsed / frames).toFixed(1)} ms`
        elapsed = frames = 0
      }
    }
    lastFrame = now
  })
}

start().catch(error => {
  console.error(error)
  const message = document.createElement('p')
  message.setAttribute('role', 'alert')
  message.textContent = 'Graphics could not start. Monsoon needs WebGPU or WebGL 2. Enable hardware acceleration or try another browser, then reload.'
  document.querySelector('main')!.replaceChildren(message)
})
