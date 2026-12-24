import { duration, pendantRelease, prescribedRelease, stoneSamples, type StoneSample,
  type Release, type Source, type Surface, type Wetting } from '@vismaya/monsoon'
import type { setupCamera } from './camera'

declare const __SCENE_REVISION__: string
const modelVersion = 'monsoon-single-drop-1'
const environment = 'still-air-room-temperature-water'
type Moment = {
  surface: Surface
  timeUs: number
  stepUs: number
  speedDivisor: number
  camera: ReturnType<ReturnType<typeof setupCamera>['snapshot']>
  profile: 'Full' | 'Reduced'
  material: { wetting: Wetting, finish: string, direction: number, stone: StoneSample, refill: boolean, depthMm: number }
  release: Pick<Release, 'diameter' | 'height' | 'initialSpeed' | 'elongation' | 'drag'>
  feed: { source: Source, rate: number } | null
}

function range(n: unknown, low: number, high: number): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= low && n <= high
}

// Admit exactly the settings that can be represented in the release controls.
function setting(n: number, low: number, high: number, scale: number) {
  return range(n, low, high) && Math.abs(n * scale - Math.round(n * scale)) < 1e-7
}

function consistentView(c: Moment['camera']) {
  if (c.preset === null) return true
  const close = c.preset === 'Stone' || c.preset === 'Puddle'
  return c.tracking === (c.preset === 'Tracking') && c.sourceView === (c.preset === 'Source macro') &&
    c.closeUp === (close ? c.preset : null) && c.fitPath === (close || c.preset === 'Overview' || c.preset === 'Profile')
}

function valid(moment: Moment) {
  const { release: r, material: m, camera: c, feed, surface } = moment
  return ['Stone', 'Limestone', 'Glass', 'Puddle'].includes(surface) &&
    [50, 100, 500, 1000, 10000].includes(moment.stepUs) &&
    [1, 4, 16, 100, 500, 1000].includes(moment.speedDivisor) &&
    ['Full', 'Reduced'].includes(moment.profile) &&
    Number.isSafeInteger(moment.timeUs) && moment.timeUs >= 0 &&
    setting(r.diameter, 0.001, 0.008, 1e4) && setting(r.height, 0.01, 0.23, 1e7) &&
    setting(r.initialSpeed, 0, 0.4, 100) && setting(r.elongation, 0, 0.05, 1000) && typeof r.drag === 'boolean' &&
    (feed === null || (['Dispenser', 'Terracotta'].includes(feed.source) && setting(feed.rate, 1e-8, 1e-7, 1e9))) &&
    ['OTS', 'Glaco', 'Hydrophilic'].includes(m.wetting) && ['Smooth', '120 grit'].includes(m.finish) &&
    [0, 45].includes(m.direction) && [1.5, 3].includes(m.depthMm) && typeof m.refill === 'boolean' &&
    stoneSamples.includes(m.stone) &&
    (surface !== 'Stone' || m.stone !== 'Limestone') && (surface !== 'Limestone' || m.stone === 'Limestone') &&
    [null, 'Overview', 'Stone', 'Puddle', 'Macro', 'Source macro', 'Profile', 'Top-down', 'Surface-level', 'Tracking'].includes(c.preset) &&
    [null, 'Stone', 'Puddle'].includes(c.closeUp) && c.fov === 32 && range(c.zoom, 0.001, 100) &&
    [c.flying, c.laboratory, c.sourceView, c.fitPath, c.tracking].every(v => typeof v === 'boolean') &&
    Array.isArray(c.position) && c.position.length === 3 && c.position.every(v => range(v, -10, 10)) &&
    Array.isArray(c.quaternion) && c.quaternion.length === 4 && c.quaternion.every(v => range(v, -1, 1)) &&
    Math.abs(Math.hypot(...c.quaternion) - 1) < 1e-6 && consistentView(c)
}

export function setupExperiments(snapshot: () => Moment, restore: (data: Moment, fall: Release, active: Release) => void) {
  const file = document.querySelector<HTMLInputElement>('#file')!
  const message = document.querySelector<HTMLElement>('#message')!
  const save = document.querySelector<HTMLButtonElement>('#save')!
  const load = document.querySelector<HTMLButtonElement>('#load')!
  let request = 0
  save.onclick = () => {
    const moment = snapshot()
    if (!valid(moment)) {
      message.textContent = 'Camera outside the supported range. Choose a closer view to save.'
      return
    }
    const data = { version: 1, modelVersion, revision: __SCENE_REVISION__, seed: 1, environment, ...moment }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `monsoon-${moment.surface}-${moment.timeUs}us.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    message.textContent = 'Saved the applied conditions and view.'
  }
  load.onclick = () => file.click()
  file.onchange = async () => {
    const selected = file.files?.[0]
    file.value = ''
    if (!selected) return
    const id = ++request
    try {
      if (selected.size > 16384) throw new Error()
      const text = await selected.text()
      if (request !== id) return
      const data = JSON.parse(text)
      if (data.version !== 1 || data.modelVersion !== modelVersion) {
        message.textContent = 'Unsupported experiment or model version. Your experiment is unchanged.'
        return
      }
      if (data.seed !== 1 || data.environment !== environment || !valid(data)) throw new Error()
      const { release, feed } = data
      const fall = prescribedRelease(release.diameter, release.height, release)
      const active = feed ? pendantRelease(feed.source, feed.rate) : fall
      if (data.timeUs > Math.round(duration(data.surface, active, data.material.stone) * 1e6)) throw new Error()
      restore(data, fall, active)
      message.textContent = 'Loaded and paused.'
    } catch {
      if (request === id) message.textContent = 'Invalid or unsafe experiment. Your experiment is unchanged.'
    }
  }
}
