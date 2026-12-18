import { CanvasTexture, MathUtils, MirroredRepeatWrapping, SRGBColorSpace } from 'three/webgpu'

function createCanvasContext(size: number) {
  const element = document.createElement('canvas')
  element.width = element.height = size
  return element.getContext('2d')!
}

// Layer coarse mottling and fine grain once, outside the render loop.
export function stoneGrain() {
  const stone = createCanvasContext(1024)
  const noise = createCanvasContext(1024)
  const pixels = noise.createImageData(1024, 1024)
  MathUtils.seededRandom(92)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const shade = MathUtils.seededRandom() * 255
    pixels.data.fill(shade, i, i + 3)
    pixels.data[i + 3] = 255
  }
  noise.putImageData(pixels, 0, 0)
  for (let size = 4; size <= 1024; size *= 2) {
    stone.globalAlpha = size === 4 ? 1 : size < 128 ? 0.16 : 0.3
    stone.drawImage(noise.canvas, 0, 0, size, size, 0, 0, 1024, 1024)
  }
  const texture = new CanvasTexture(stone.canvas)
  texture.wrapS = texture.wrapT = MirroredRepeatWrapping
  return texture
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
