import {
  MathUtils, Vector3, DirectionalLight, HemisphereLight, Mesh, MeshStandardNodeMaterial,
  PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, MeshBasicNodeMaterial,
} from 'three/webgpu'
import { color, mix, positionWorld, smoothstep, positionGeometry, normalWorldGeometry, normalWorld, vec3, cameraPosition,
  vec2, texture, uniform, distance, reflect, refract } from 'three/tsl'
import { reflectedSky, stoneTextures } from './daylight'
import { prototypeRelease } from './flight'
import type { Release } from './formation'
import { createSource } from './source'
export { prototypeRelease, prescribedRelease } from './flight'
export { pendantRelease, type Release, type Source } from './formation'

export type Surface = 'Stone' | 'Puddle'
export type CameraPreset = 'Overview' | Surface | 'Macro' | 'Source macro' | 'Profile' | 'Top-down' | 'Surface-level' | 'Tracking'
const absorptionTime = 0.1
const rippleTime = 0.25
const compressionTime = 0.025
const seed = 1
const stoneHeight = 0.003

export function duration(surface: Surface, release: Release) {
  return release.contact + (surface === 'Stone' ? absorptionTime : rippleTime)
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
  const trackingCenter = new Vector3()
  const sourceCenter = new Vector3()
  function frame(preset: CameraPreset, width: number, height: number, release: Release, surface: Surface) {
    camera.aspect = width / height
    camera.zoom = 1
    const stretch = Math.max(1, release.height / prototypeRelease.height)
    if (preset === 'Overview') {
      // Keep both landing points clear of the controls on narrow or short screens.
      const scale = Math.max(1, 0.86 / camera.aspect, 470 / height) * stretch
      camera.position.set(0, 0.047 * stretch + 0.123 * scale, 0.34 * scale)
      camera.lookAt(0, 0.047 * stretch, 0)
    } else if (preset === 'Stone' || preset === 'Puddle') {
      // Look down the fall steeply enough to include both release and contact.
      const target = landing[preset].clone()
      target.y += 0.061 * stretch
      camera.position.set(0, 0.17, 0.102).multiplyScalar(stretch).add(target)
      camera.lookAt(target)
    } else {
      // Fixed fields of view for comparing different diameters at the same scale.
      const target = landing[surface].clone()
      if (preset === 'Profile') {
        target.y += release.height / 2 + release.initialRadius
        camera.position.set(0, 0, 0.23 * stretch)
      } else if (preset === 'Source macro') {
        target.copy(sourceCenter)
        camera.position.set(0, -0.003, 0.05)
        camera.zoom = 1.8
      } else if (preset === 'Top-down') {
        camera.position.set(0, 0.26, 0)
        camera.zoom = 4
      } else {
        if (preset === 'Tracking') target.copy(trackingCenter)
        else target.y += 0.003
        if (preset === 'Surface-level') camera.position.set(0, 0.001, 0.082)
        else camera.position.set(0, 0.024, 0.05)
        camera.zoom = 1.6
      }
      if (preset !== 'Profile') camera.zoom *= Math.min(1, camera.aspect * 0.85, height / 460)
      camera.position.add(target)
      camera.lookAt(target)
    }
    camera.updateProjectionMatrix()
  }

  // Fit the entire path, independent of the current instant. The studio supplies
  // the clear fractions of the upper and lower halves of the viewport.
  function fitFall(surface: Surface, above: number, below: number, { initialRadius: radius, height }: Release) {
    const release = landing[surface].clone()
    release.y += height + radius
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
  const ambient = new HemisphereLight(0xdeefff, 0x53615b, 1.7)
  scene.add(sun, ambient)
  const lab = uniform(0)
  function setLaboratory(enabled: boolean) {
    lab.value = enabled ? 1 : 0
    sun.color.setHex(enabled ? 0xffffff : 0xffedd3)
    ambient.color.setHex(enabled ? 0xffffff : 0xdeefff)
  }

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
  const beadRadius = uniform(0.004)
  const shade = mix(1, smoothstep(beadRadius, beadRadius.mul(2.25), distance(positionWorld, dropCenter)), beadScaleY.mul(0.64))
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
  // Carry the contact line at the cap's intersection with the plane,
  // including the early frames when the broader response is occluded.
  const contactRadius = uniform(0)
  const contactWeight = uniform(0)
  const rim = smoothstep(0, 0.0006, fromImpact.sub(contactRadius).abs()).oneMinus().mul(contactWeight)
  const wet = smoothstep(0, 0.0015, reach.sub(fromImpact)).max(rim)
  const sample = mix(mineral, color(0x859399), lab.mul(0.88))
  stone.colorNode = sample.mul(edge.mul(0.7).add(0.3)).mul(shade).mul(mix(1, 0.23, wet))

  const puddle = new MeshBasicNodeMaterial()
  // A traveling crest with weaker trailing waves tilts the reflected view of the sky.
  const rippleRadius = uniform(0)
  const rippleStrength = uniform(0)
  const rippleWidth = uniform(0.004)
  const radial = positionWorld.xz.sub(dropCenter.xz).div(fromImpact.max(0.004))
  const behind = rippleRadius.sub(fromImpact)
  const envelope = smoothstep(rippleWidth.negate(), 0, behind).mul(smoothstep(0, 0.023, behind).oneMinus())
  const slope = behind.mul(2 * Math.PI / 0.012).cos().mul(envelope).mul(rippleStrength).sub(rim.mul(0.12))
  const tilt = radial.mul(slope)
  const normal = vec3(tilt.x, 1, tilt.y).normalize()
  const ray = positionWorld.sub(cameraPosition).normalize()
  const reflected = reflect(ray, normal)
  const skyMap = reflectedSky()
  // Mirror the canopy behind the viewer and bound the projection at side angles.
  function skyUV(direction: typeof reflected) {
    return direction.xy.div(direction.z.abs().max(0.7)).mul(vec2(0.83, 1.25)).add(vec2(0.5, 0))
  }
  // A plain backdrop and a broad strip light isolate the silhouette in the lab.
  const backdrop = color(0x344952)
  scene.backgroundNode = mix(texture(skyMap, skyUV(normalWorldGeometry)).rgb, backdrop, lab)
  function sky(direction: typeof reflected) {
    const panel = mix(backdrop, color(0xe5f5fa), smoothstep(0.1, 0.8, direction.y))
    return mix(texture(skyMap, skyUV(direction)).rgb, panel, lab)
  }
  // The face tilted away from the viewer reflects more sky at grazing incidence.
  const reflectance = ray.dot(normal).sub(ray.y).mul(1.8).add(0.72).clamp()
  puddle.colorNode = mix(color(0x143336).mul(grain).mul(shade), sky(reflected), reflectance)
  scene.add(new Mesh(ground, stone), new Mesh(new PlaneGeometry(8, 8).rotateX(-Math.PI / 2), puddle))
  const dropMaterial = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  // Retire the prototype lens as it flattens. Otherwise the whole disc
  // catches the lab panel at grazing incidence just before it disappears.
  dropMaterial.opacityNode = smoothstep(0, 1, beadScaleY)
  const cutHeight = uniform(1)
  dropMaterial.maskNode = positionWorld.y.lessThanEqual(cutHeight)
  const drop = new Mesh(new SphereGeometry(1, 96, 64), dropMaterial)

  // Project downward rays onto a local flat target. Blur the transition at
  // the horizon where an infinite plane would amplify tiny changes in angle.
  const targetHeight = uniform(0)
  function surroundings(origin: typeof positionWorld, direction: typeof reflected) {
    const travel = origin.y.sub(targetHeight).div(direction.y.negate().max(0.05))
    const hit = origin.xz.add(direction.xz.mul(travel))
    const rock = texture(maps.grain, hit.mul(2.4).add(0.5)).r
    const floor = mix(color(0x887963).mul(rock), color(0x76858a), lab)
    const water = sky(reflect(direction, vec3(0, 1, 0))).mul(0.72)
    const groundLight = mix(floor, water, smoothstep(-0.01, 0.01, hit.x))
    return mix(groundLight, sky(direction), smoothstep(-0.05, 0.05, direction.y))
  }

  // Trace the chord in unit sphere coordinates. Transform both surface
  // normals by the inverse axes so refraction follows the moving ellipsoid.
  const axes = uniform(drop.scale)
  const entry = positionGeometry.normalize()
  const outward = entry.div(axes).normalize()
  const ior = 1.333
  const inside = refract(ray, outward, 1 / ior)
  const chord = inside.div(axes).normalize()
  const exit = entry.sub(chord.mul(entry.dot(chord).mul(2)))
  const inward = exit.div(axes).normalize().negate()
  const transmitted = refract(inside, inward, ior)
  const mirror = reflect(ray, outward)
  const reflectedLight = surroundings(positionWorld, mirror)
  const transmittedLight = surroundings(dropCenter.add(exit.mul(axes)), transmitted)
  const fresnel = ray.dot(outward).add(1).clamp().pow(5).mul(0.98).add(0.02)
  // Fade to the reflected environment near total internal reflection.
  const escape = smoothstep(0.66, 0.69, inside.dot(inward).negate())
  const sunlight = smoothstep(0.965, 1, mirror.dot(vec3(sun.position.clone().normalize()))).pow(3)
  const softbox = smoothstep(0.94, 1, mirror.dot(vec3(-0.45, 0.6, 0.66).normalize()))
  const glint = mix(sunlight, softbox, lab)
  dropMaterial.colorNode = mix(reflectedLight, transmittedLight, fresnel.oneMinus().mul(escape)).add(glint)
  scene.add(drop)

  const bridgeMaterial = new MeshBasicNodeMaterial()
  const bridgeRay = reflect(ray, normalWorld)
  const reflection = surroundings(positionWorld, bridgeRay)
  const transmission = surroundings(positionWorld, refract(ray, normalWorld, 1 / ior))
  const bridgeFresnel = ray.dot(normalWorld).add(1).clamp().pow(5).mul(0.98).add(0.02)
  // A vertical strip light keeps the nearly cylindrical throat legible
  // when both reflected and transmitted rays sample the plain backdrop.
  const strip = smoothstep(0.78, 1, bridgeRay.x.abs()).mul(lab).mul(0.32)
  bridgeMaterial.colorNode = mix(transmission, reflection, bridgeFresnel).add(strip)
  const source = createSource(maps.grain, maps.patches, bridgeMaterial)
  scene.add(source.group)

  function placeDrop(surface: Surface, time: number, release: Release) {
    const { sample, contact, formation } = release
    const onStone = surface === 'Stone'
    targetHeight.value = landing[surface].y
    const pendant = formation && time < formation.detach ? formation.profile(time) : undefined
    source.group.position.copy(landing[surface])
    source.group.position.y += formation?.elevation ?? release.height + release.initialRadius * 2
    sourceCenter.copy(source.group.position)
    sourceCenter.y -= 0.004
    source.update(formation, time, pendant)
    cutHeight.value = pendant ? source.group.position.y - pendant.length : 1
    const flight = sample(time)
    const { horizontal, vertical } = pendant ?? flight
    const gap = pendant && formation ? formation.elevation - pendant.bottom : flight.gap
    const speed = pendant && formation ? (pendant.center - formation.profile(Math.max(0, time - 1e-6)).center) / 1e-6 : flight.speed
    beadRadius.value = pendant ? Math.min(horizontal, formation!.radius * 2) : horizontal
    const age = Math.max(0, time - contact)
    const soaking = onStone && time >= contact
    const progress = soaking ? Math.min(1, age / absorptionTime) : 0
    const original = release.diameter === prototypeRelease.diameter && !release.drag &&
      !release.elongation && !release.initialSpeed && release.height === prototypeRelease.height
    // Keep the crown moving at the incident speed, then ease its descent.
    // The opaque surface clips the ellipsoid into a cap. The cut grows
    // from the lower pole to its equator over one radius transit time.
    const decay = original ? 0 : Math.max(0, speed / (2 * vertical) - 1 / compressionTime)
    const remaining = Math.max(0, contact + compressionTime - time)
    const thickness = age > 0 ? remaining / compressionTime * Math.exp(-decay * age) : 1
    const radius = original ? horizontal : horizontal * (1 + 0.5 * (1 - thickness))
    const cut = original || !age ? 0 : Math.min(1, age * speed / vertical)
    const axis = 2 * vertical * thickness / (2 - cut)
    contactRadius.value = radius * Math.sqrt(cut * (2 - cut))
    contactWeight.value = Math.min(1, 2 * cut) * thickness
    beadScaleY.value = thickness
    drop.visible = thickness > 1e-6 && vertical > 0
    drop.scale.set(radius, axis, radius)
    drop.position.copy(landing[surface])
    drop.position.y += gap + axis * (1 - cut)
    dropCenter.value.copy(drop.position)
    trackingCenter.copy(drop.position)
    if (pendant) trackingCenter.y = source.group.position.y - pendant.center
    // Preserve the original reference shot. For prescribed drips, grow
    // the prototype footprint over two diameter transit times. This
    // is a visual transition, not a prediction of spreading or recoil.
    const transit = Math.min(1, age * speed / (2 * release.diameter))
    const onset = original ? 1 : transit * (2 - transit)
    rippleRadius.value = 0.0055 * onset + age * 0.24
    rippleWidth.value = Math.max(1e-6, 0.004 * onset)
    rippleStrength.value = !onStone && time >= contact ? -0.105 / (1 + age * 3) : 0
    wetRadius.value = soaking ? (0.009 + 0.004 * Math.sqrt(progress)) * onset : 0
    return { gap, speed, pendant,
      width: 2 * (pendant && pendant.depth < vertical ? pendant.neck : horizontal),
      height: pendant?.bottom ?? 2 * vertical,
      volume: pendant ? 0 : 4 * Math.PI * horizontal ** 2 * vertical / 3 }
  }
  return { scene, camera, frame, fitFall, landing, dropCenter: trackingCenter, sourceCenter, placeDrop, setLaboratory }
}
