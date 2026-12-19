import {
  MathUtils, Vector3, DirectionalLight, HemisphereLight, Mesh, MeshStandardNodeMaterial,
  PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, MeshBasicNodeMaterial,
} from 'three/webgpu'
import { color, mix, positionWorld, smoothstep, normalView, normalWorldGeometry, vec3, cameraPosition,
  vec2, texture, uniform, distance, reflect } from 'three/tsl'
import { reflectedSky, stoneTextures } from './daylight'

export type Surface = 'Stone' | 'Puddle'
export type CameraPreset = 'Overview' | Surface
export const contact = 0.15
const absorptionTime = 0.1
const rippleTime = 0.25
const compressionTime = 0.025
const seed = 1
const stoneHeight = 0.003
const radius = 0.004
const gravity = 9.81

function gapAt(time: number) {
  return 0.5 * gravity * (contact ** 2 - Math.min(time, contact) ** 2)
}

export function duration(surface: Surface) {
  return contact + (surface === 'Stone' ? absorptionTime : rippleTime)
}

export function createScene() {
  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 0.01, 10)
  // Both surfaces use the same seeded distance from the center.
  const offset = 0.045 + 0.012 * MathUtils.seededRandom(seed)
  const landing = {
    Stone: new Vector3(-offset, stoneHeight, 0),
    Puddle: new Vector3(offset, 0, 0),
  }
  function frame(preset: CameraPreset, width: number, height: number) {
    camera.aspect = width / height
    camera.zoom = 1
    if (preset === 'Overview') {
      // Keep both landing points clear of the controls on narrow or short screens.
      const scale = Math.max(1, 0.86 / camera.aspect, 470 / height)
      camera.position.set(0, 0.047 + 0.123 * scale, 0.34 * scale)
      camera.lookAt(0, 0.047, 0)
    } else {
      // Look down the fall steeply enough to include both release and contact.
      const target = landing[preset].clone()
      target.y += 0.061
      camera.position.set(0, 0.17, 0.102).add(target)
      camera.lookAt(target)
    }
    camera.updateProjectionMatrix()
  }

  // Fit the entire path, independent of the current instant. The studio supplies
  // the clear fractions of the upper and lower halves of the viewport.
  function fitFall(surface: Surface, above: number, below: number) {
    const release = landing[surface].clone()
    release.y += gapAt(0) + radius
    camera.worldToLocal(release)
    const impact = camera.worldToLocal(landing[surface].clone())
    const slope = Math.tan(MathUtils.degToRad(camera.fov / 2))
    if (release.z >= -radius || impact.z >= 0) return
    const top = (release.y + radius) / (-release.z - radius)
    const bottom = impact.y / impact.z
    camera.zoom = slope / Math.max(slope, top / above, bottom / below)
    camera.updateProjectionMatrix()
  }

  const sun = new DirectionalLight(0xffedd3, 2.6)
  sun.position.set(-3, 4, -2)
  scene.add(sun, new HemisphereLight(0xdeefff, 0x53615b, 1.7))

  // The flat stone slopes into a shallow basin at its irregular edge.
  const ground = new PlaneGeometry(0.6, 0.8, 100, 160).rotateX(-Math.PI / 2)
  const vertices = ground.getAttribute('position')
  for (let i = 0; i < vertices.count; i++) {
    // Concentrate mesh detail near the two impacts.
    const depth = vertices.getZ(i)
    const z = depth + Math.sign(depth) * 4 * (Math.max(0, Math.abs(depth) - 0.15) / 0.25) ** 4
    vertices.setZ(i, z)
    const x = vertices.getX(i)
    if (Math.abs(x) > 0.299) vertices.setX(i, Math.sign(x) * 4)
    const edge = -0.075 * Math.sin(z * 6) + 0.009 * Math.sin(z * 54) + 0.003 * Math.sin(z * 240)
    vertices.setY(i, stoneHeight * Math.min(1, Math.max(-1, (edge - vertices.getX(i)) * 70)))
  }
  ground.computeVertexNormals()
  const stone = new MeshStandardNodeMaterial({ roughness: 0.9 })
  const dropCenter = uniform(new Vector3())
  const beadScaleY = uniform(1)
  const shade = mix(1, smoothstep(0.004, 0.009, distance(positionWorld, dropCenter)), beadScaleY.mul(0.64))
  const maps = stoneTextures()
  const uv = positionWorld.xz.mul(2.4).add(0.5)
  const grain = texture(maps.grain, uv).r
  const patches = texture(maps.patches, uv).r
  const cracks = smoothstep(0.08, 0.26, patches).oneMinus()
  const pigment = grain.add(patches.sub(0.5).mul(0.34)).sub(cracks.mul(0.23))
  const mineral = mix(color(0x302e2b), color(0xbeaf99), smoothstep(0.2, 0.8, pigment))
  const edge = smoothstep(0, stoneHeight, positionWorld.y)
  // Vary the absorption front with the pores in the stone. Keep the grain underneath.
  const wetRadius = uniform(0)
  const reach = wetRadius.mul(pigment.oneMinus().add(0.5))
  const fromImpact = distance(positionWorld.xz, dropCenter.xz)
  const wet = smoothstep(0, 0.0015, reach.sub(fromImpact))
  stone.colorNode = mineral.mul(edge.mul(0.7).add(0.3)).mul(shade).mul(mix(1, 0.23, wet))

  const puddle = new MeshBasicNodeMaterial()
  // A traveling crest with weaker trailing waves tilts the reflected view of the sky.
  const rippleRadius = uniform(0)
  const rippleStrength = uniform(0)
  const radial = positionWorld.xz.sub(dropCenter.xz).div(fromImpact.max(0.004))
  const behind = rippleRadius.sub(fromImpact)
  const envelope = smoothstep(-0.004, 0, behind).mul(smoothstep(0, 0.023, behind).oneMinus())
  const slope = behind.mul(2 * Math.PI / 0.012).cos().mul(envelope).mul(rippleStrength)
  const tilt = radial.mul(slope)
  const normal = vec3(tilt.x, 1, tilt.y).normalize()
  const ray = positionWorld.sub(cameraPosition).normalize()
  const reflected = reflect(ray, normal)
  const skyMap = reflectedSky()
  // Mirror the canopy behind the viewer and bound the projection at side angles.
  function skyUV(direction: typeof reflected) {
    return direction.xy.div(direction.z.abs().max(0.7)).mul(vec2(0.83, 1.25)).add(vec2(0.5, 0))
  }
  scene.backgroundNode = texture(skyMap, skyUV(normalWorldGeometry))
  const reflection = texture(skyMap, skyUV(reflected)).rgb
  // The face tilted away from the viewer reflects more sky at grazing incidence.
  const reflectance = ray.dot(normal).sub(ray.y).mul(1.8).add(0.72).clamp()
  puddle.colorNode = mix(color(0x143336).mul(grain).mul(shade), reflection, reflectance)
  scene.add(new Mesh(ground, stone), new Mesh(new PlaneGeometry(8, 8).rotateX(-Math.PI / 2), puddle))
  const dropMaterial = new MeshBasicNodeMaterial()
  // Approximate the inverted view through a spherical lens and a bright sky rim.
  const lens = normalView.xy.mul(vec2(0.45, -0.9)).add(vec2(0.5, 0.12))
  const refracted = texture(skyMap, lens).rgb.mul(1.3)
  const rim = smoothstep(0.12, 0.4, normalView.z)
  const highlight = normalView.dot(vec3(-0.45, 0.61, 0.65))
  const glint = smoothstep(0.89, 1, highlight).pow(5)
  dropMaterial.colorNode = mix(color(0xe1fcff), refracted, rim).add(glint)
  const drop = new Mesh(new SphereGeometry(radius, 48, 32), dropMaterial)
  scene.add(drop)

  function placeDrop(surface: Surface, time: number) {
    const onStone = surface === 'Stone'
    // Free fall from rest. End exactly when the bottom of the drop touches.
    const gap = gapAt(time)
    const age = Math.max(0, time - contact)
    const soaking = onStone && time >= contact
    const progress = soaking ? Math.min(1, age / absorptionTime) : 0
    // Subtract from the end time so the last tick cannot leave a coplanar sliver.
    const remaining = contact + compressionTime - time
    const thickness = time >= contact ? Math.max(0, remaining / compressionTime) : 1
    beadScaleY.value = thickness
    drop.visible = thickness > 0
    drop.scale.y = thickness
    drop.position.copy(landing[surface])
    drop.position.y += gap + radius * thickness
    dropCenter.value.copy(drop.position)
    rippleRadius.value = 0.0055 + age * 0.24
    rippleStrength.value = !onStone && time >= contact ? -0.105 / (1 + age * 3) : 0
    wetRadius.value = soaking ? 0.009 + 0.004 * Math.sqrt(progress) : 0
    return { diameter: 2 * radius, gap, speed: gravity * Math.min(time, contact) }
  }
  return { scene, camera, frame, fitFall, landing, placeDrop }
}
