import { CanvasTexture, MathUtils, MirroredRepeatWrapping, SRGBColorSpace } from 'three/webgpu'

function createCanvasContext(size: number) {
  const element = document.createElement('canvas')
  element.width = element.height = size
  return element.getContext('2d')!
}

// Displace the split at successively smaller scales to get chipped, angular edges.
function fissure(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number) {
  if (Math.hypot(dx, dy) < 3) {
    ctx.lineTo(x + dx, y + dy)
    return
  }
  const bend = (MathUtils.seededRandom() - 0.5) * 0.38
  const mx = dx / 2 - dy * bend
  const my = dy / 2 + dx * bend
  fissure(ctx, x, y, mx, my)
  fissure(ctx, x + mx, y + my, dx - mx, dy - my)
}

// Layer the fine grain and coarser mineral patches once, outside the render loop.
export const stoneFrequency = 2.4
export function stoneTextures(impactX: number) {
  const resolution = 1024
  const stone = createCanvasContext(resolution)
  const weathering = createCanvasContext(resolution)
  const noise = createCanvasContext(resolution)
  const pixels = noise.createImageData(resolution, resolution)
  MathUtils.seededRandom(92)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const shade = MathUtils.seededRandom() * 255
    pixels.data.fill(shade, i, i + 3)
    pixels.data[i + 3] = 255
  }
  noise.putImageData(pixels, 0, 0)
  function layer(ctx: CanvasRenderingContext2D, size: number, opacity: number) {
    ctx.globalAlpha = size === 4 ? 1 : opacity
    ctx.drawImage(noise.canvas, 0, 0, size, size, 0, 0, resolution, resolution)
  }
  for (let size = 4; size <= resolution; size *= 2) {
    layer(stone, size, size < 128 ? 0.16 : 0.3)
    if (size <= 128) layer(weathering, size, 0.23)
  }
  for (let i = 0; i < 28; i++) {
    const x = MathUtils.seededRandom() * resolution
    const y = MathUtils.seededRandom() * resolution
    const angle = MathUtils.seededRandom() * Math.PI * 2
    const length = 32 + MathUtils.seededRandom() * 110
    weathering.beginPath()
    for (const turn of [0, 2.5, 4]) {
      const span = turn === 0 ? length : length * 0.45
      weathering.moveTo(x, y)
      fissure(weathering, x, y, span * Math.cos(angle + turn), span * Math.sin(angle + turn))
    }
    weathering.lineWidth = 4
    weathering.globalAlpha = 0.24
    weathering.stroke()
    weathering.lineWidth = 1.65
    weathering.globalAlpha = 1
    weathering.stroke()
  }
  const grain = new CanvasTexture(stone.canvas)
  const patches = new CanvasTexture(weathering.canvas)
  grain.wrapS = grain.wrapT = patches.wrapS = patches.wrapT = MirroredRepeatWrapping
  // Keep a small patch around the landing in CPU memory. Texture V
  // increases towards the top of the canvas. Sample in metres from impact.
  const scale = resolution * stoneFrequency
  const centre = resolution / 2 + impactX * scale
  const left = Math.floor(centre) - 64
  const local = stone.getImageData(left, resolution / 2 - 64, 128, 128)
  function grainAt(x: number, z: number) {
    const column = Math.floor(centre - left + x * scale)
    const row = Math.floor(64 - z * scale)
    return local.data[(row * local.width + column) * 4] / 255
  }
  return { grain, patches, grainAt }
}

// Project the maximum contact polygon back onto the rock. Canvas Y runs
// against world Z. Leave room around the nominal radius for the grain.
export function wetTrace() {
  const ctx = createCanvasContext(512)
  const mask = new CanvasTexture(ctx.canvas)
  let previous: number | undefined
  function scale(radius: number, edge: Float64Array) {
    if (radius !== previous) {
      ctx.clearRect(0, 0, 512, 512)
      ctx.beginPath()
      edge.forEach((r, i) => {
        const angle = 2 * Math.PI * i / edge.length
        ctx.lineTo(256 - 200 * r * Math.cos(angle), 256 - 200 * r * Math.sin(angle))
      })
      ctx.filter = 'blur(4px)'
      ctx.fillStyle = 'white'
      ctx.fill()
      mask.needsUpdate = true
      previous = radius
    }
    return 200 / (512 * radius)
  }
  return { mask, scale }
}

// A soft canopy frames the patch of daylight reflected by the still water.
export function reflectedSky() {
  const sky = createCanvasContext(768)
  const gradient = sky.createLinearGradient(0, 0, 0, 768)
  gradient.addColorStop(0, '#497f96')
  gradient.addColorStop(0.53, '#c4e3eb')
  gradient.addColorStop(0.72, '#fff7e3')
  gradient.addColorStop(1, '#71968b')
  sky.fillStyle = gradient
  sky.fillRect(0, 0, 768, 768)
  const trees = createCanvasContext(768)
  const random = MathUtils.seededRandom
  random(8)
  for (let i = 0; i < 130; i++) {
    const x = random() * 768
    const y = 760 - random() * (140 + Math.abs(x - 530) * 1.56)
    for (let j = 0; j < 60; j++) {
      trees.fillStyle = ['#09282b', '#173d38', '#32554a', '#516c4b'][j % 4]
      trees.beginPath()
      trees.ellipse(x + random() * 110 - 55, y + random() * 120 - 60,
        5 + random() * 15, 3 + random() * 6, random() * Math.PI, 0, 2 * Math.PI)
      trees.fill()
    }
  }
  sky.filter = 'blur(5px)'
  sky.drawImage(trees.canvas, 0, 0)
  const texture = new CanvasTexture(sky.canvas)
  texture.wrapS = MirroredRepeatWrapping
  texture.colorSpace = SRGBColorSpace
  return texture
}
