import {
  Vector3, DirectionalLight, HemisphereLight, Mesh, MeshStandardNodeMaterial,
  PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, MeshBasicNodeMaterial,
} from 'three/webgpu'
import { color, mix, positionWorld, smoothstep, normalView, vec3, cameraPosition,
  vec2, texture, uniform, distance } from 'three/tsl'
import { reflectedSky, stoneGrain } from './daylight'

export const stoneHeight = 0.003

export function createScene() {
  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 0.01, 10)
  camera.position.set(0, 0.17, 0.34)
  camera.lookAt(0, 0.047, 0)

  const sun = new DirectionalLight(0xffedd3, 2.6)
  sun.position.set(-3, 4, -2)
  scene.add(sun, new HemisphereLight(0xdeefff, 0x53615b, 1.7))

  // The flat stone slopes into a shallow basin at its irregular edge.
  const ground = new PlaneGeometry(0.6, 0.8, 100, 160).rotateX(-Math.PI / 2)
  const vertices = ground.getAttribute('position')
  for (let i = 0; i < vertices.count; i++) {
    // Concentrate mesh detail near the two impacts.
    const depth = vertices.getZ(i)
    const z = depth - 4 * (Math.max(0, -depth - 0.15) / 0.25) ** 4
    vertices.setZ(i, z)
    const x = vertices.getX(i)
    if (Math.abs(x) > 0.299) vertices.setX(i, Math.sign(x) * 4)
    const edge = -0.075 * Math.sin(z * 6) + 0.009 * Math.sin(z * 54) + 0.003 * Math.sin(z * 240)
    vertices.setY(i, stoneHeight * Math.min(1, Math.max(-1, (edge - vertices.getX(i)) * 70)))
  }
  ground.computeVertexNormals()
  const stone = new MeshStandardNodeMaterial({ roughness: 0.9 })
  const dropCenter = uniform(new Vector3())
  const shade = smoothstep(0.004, 0.009, distance(positionWorld, dropCenter)).mul(0.64).add(0.36)
  const grain = texture(stoneGrain(), positionWorld.xz.mul(2.4).add(0.5)).r
  const mineral = mix(color(0x302e28), color(0xbaa68a), smoothstep(0.22, 0.78, grain))
  const edge = smoothstep(0, stoneHeight, positionWorld.y)
  stone.colorNode = mineral.mul(edge.mul(0.7).add(0.3)).mul(shade)

  const puddle = new MeshBasicNodeMaterial()
  const ray = positionWorld.sub(cameraPosition)
  const skyUV = ray.xy.div(ray.z).mul(vec2(-0.83, 1.25)).add(vec2(0.5, 0))
  const skyMap = reflectedSky()
  const reflection = texture(skyMap, skyUV).rgb
  puddle.colorNode = mix(color(0x143336).mul(grain), reflection, 0.72).mul(shade)
  scene.add(new Mesh(ground, stone), new Mesh(new PlaneGeometry(8, 8).rotateX(-Math.PI / 2), puddle))
  const dropMaterial = new MeshBasicNodeMaterial()
  // Approximate the inverted view through a spherical lens and a bright sky rim.
  const lens = normalView.xy.mul(vec2(0.45, -0.9)).add(vec2(0.5, 0.12))
  const refracted = texture(skyMap, lens).rgb.mul(1.3)
  const rim = smoothstep(0.12, 0.4, normalView.z)
  const highlight = normalView.dot(vec3(-0.45, 0.61, 0.65))
  const glint = smoothstep(0.89, 1, highlight).pow(5)
  dropMaterial.colorNode = mix(color(0xe1fcff), refracted, rim).add(glint)
  const radius = 0.004
  const drop = new Mesh(new SphereGeometry(radius, 48, 32), dropMaterial)
  scene.add(drop)
  function placeDrop(x: number, height: number, z: number) {
    drop.position.set(x, height + radius, z)
    dropCenter.value.copy(drop.position)
  }
  return { scene, camera, placeDrop }
}
