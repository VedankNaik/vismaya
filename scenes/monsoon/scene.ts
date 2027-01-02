import {
  BoxGeometry, MathUtils, Vector3, DirectionalLight, HemisphereLight, Mesh, MeshStandardNodeMaterial,
  PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, MeshBasicNodeMaterial,
} from 'three/webgpu'
import { color, mix, positionWorld, smoothstep, positionGeometry, normalWorldGeometry, normalWorld, vec3, cameraPosition,
  vec2, texture, uniform, distance, reflect, refract } from 'three/tsl'
import { reflectedSky, stoneFrequency, stoneTextures, wetTrace } from './daylight'
import { prototypeRelease } from './flight'
import type { Release } from './formation'
import { createSource } from './source'
import { createFilm } from './film'
import { stoneImpact, stoneProfile, type StoneSample } from './stone'
import { createBeads, glassBreakup } from './splash'
import { basinImpact, createBasin, shoreline } from './basin'
import { spreading, type Wetting } from './glass'
import { limestoneDeposit, limestoneImpact } from './limestone'
export { limestoneImpact, spreading, type Wetting }
export { stoneImpact, stoneSamples, type StoneSample } from './stone'
export { prototypeRelease, prescribedRelease } from './flight'
export { pendantRelease, type Release, type Source } from './formation'

export type Surface = 'Stone' | 'Puddle' | 'Glass' | 'Limestone'
export type CameraPreset = 'Overview' | 'Stone' | 'Puddle' | 'Macro' | 'Source macro' | 'Profile' | 'Top-down' | 'Surface-level' | 'Tracking'
const absorptionTime = 0.1
const rippleTime = 0.25
const compressionTime = 0.025
const seed = 1
const stoneHeight = 0.003

export function duration(surface: Surface, release: Release, stone: StoneSample) {
  if (surface === 'Stone' && stone === 'Repellent') return release.contact + stoneImpact(release).landing
  if (surface === 'Limestone') return release.contact + limestoneImpact(release).depletion
  if (surface === 'Glass') {
    const { timeToMax, recoilTime } = spreading(release)
    return release.contact + timeToMax + 5 * recoilTime
  }
  return release.contact + (surface === 'Puddle' ? rippleTime : absorptionTime)
}

export function createScene() {
  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 0.01, 10)
  // Both surfaces use the same seeded distance from the center.
  const offset = 0.045 + 0.012 * MathUtils.seededRandom(seed)
  const landing = {
    Stone: new Vector3(-offset, stoneHeight, 0),
    Limestone: new Vector3(-offset, stoneHeight, 0),
    Glass: new Vector3(-offset, stoneHeight + 0.001, 0),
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
        // Inspect the landing below the opaque source at the same scale.
        const distance = release.formation ? 0.10 : 0.26
        camera.position.set(0, distance, 0)
        camera.zoom = 4 * distance / 0.26
      } else {
        if (preset === 'Tracking') target.copy(trackingCenter)
        else target.y += 0.003
        if (preset === 'Surface-level') camera.position.set(0, 0.001, 0.082)
        else camera.position.set(0, 0.024, 0.05)
        camera.zoom = 1.6
      }
      if ((surface === 'Glass' || surface === 'Limestone') && (preset === 'Surface-level' || preset === 'Top-down')) {
        // Resolve a sub-millimetre rim, allowing room for larger drips.
        camera.zoom *= Math.min(2, 0.005 / release.diameter)
        if (preset === 'Surface-level') {
          target.y = landing[surface].y + release.diameter * 0.42
          camera.position.y = 0.0004
        }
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
    const edge = shoreline(z)
    vertices.setY(i, stoneHeight * Math.min(1, Math.max(-1, (edge - vertices.getX(i)) * 70)))
  }
  ground.computeVertexNormals()
  const stone = new MeshStandardNodeMaterial({ roughness: 0.9 })
  const bed = uniform(-stoneHeight)
  stone.positionNode = vec3(positionGeometry.x, positionGeometry.y.max(bed), positionGeometry.z)
  const dropCenter = uniform(new Vector3())
  const beadScaleY = uniform(1)
  const beadRadius = uniform(0.004)
  const shade = mix(1, smoothstep(beadRadius, beadRadius.mul(2.25), distance(positionWorld, dropCenter)), beadScaleY.mul(0.64))
  const maps = stoneTextures(landing.Stone.x)
  const uv = positionWorld.xz.mul(stoneFrequency).add(0.5)
  function rockAt(coords: typeof uv) {
    const grain = texture(maps.grain, coords).r
    const patches = texture(maps.patches, coords).r
    const cracks = smoothstep(0.08, 0.26, patches).oneMinus()
    const pigment = grain.add(patches.sub(0.5).mul(0.34)).sub(cracks.mul(0.23))
    const mineral = mix(color(0x302e2b), color(0xbeaf99), smoothstep(0.2, 0.8, pigment))
    return { grain, pigment, sample: mix(mineral, color(0x859399), lab.mul(0.88)) }
  }
  const { grain, pigment, sample } = rockAt(uv)
  const edge = smoothstep(0, stoneHeight, positionWorld.y)
  // Vary the absorption front with the pores in the stone. Keep the grain underneath.
  const wetRadius = uniform(0)
  const stoneFilm = uniform(0)
  const recoilFilm = uniform(0)
  // Let the grain modulate the stain inside the maximum contact circle.
  const stain = pigment.mul(-0.12).add(1.02).clamp(0.9, 1)
  const reach = wetRadius.mul(mix(pigment.oneMinus().add(0.5), stain, recoilFilm))
  const fromImpact = distance(positionWorld.xz, dropCenter.xz)
  // Carry the contact line at the cap's intersection with the plane,
  // including the early frames when the broader response is occluded.
  const contactRadius = uniform(0)
  const contactWeight = uniform(0)
  const rim = smoothstep(0, 0.0006, fromImpact.sub(contactRadius).abs()).oneMinus().mul(contactWeight)
  const trace = wetTrace()
  const traceScale = uniform(0)
  const traceUV = positionWorld.xz.sub(dropCenter.xz).mul(traceScale).add(0.5)
  const coverage = texture(trace.mask, traceUV).a
  const damp = smoothstep(0.14, 0.86, coverage.mul(grain.oneMinus().add(0.5))).mul(0.86)
  const wet = mix(smoothstep(0, mix(0.0015, 0.00024, stoneFilm), reach.sub(fromImpact)).max(rim),
    damp, traceScale.min(1))
  const wetReflectance = 0.23
  stone.colorNode = sample.mul(edge.mul(0.7).add(0.3)).mul(shade).mul(mix(1, wetReflectance, wet))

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
  const normal = normalWorld.add(vec3(tilt.x, 0, tilt.y)).normalize()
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
  const calm = new PlaneGeometry(8, 8).rotateX(-Math.PI / 2)
  const pool = createBasin(offset)
  const water = new Mesh<PlaneGeometry | typeof pool.geometry>(calm, puddle)
  scene.add(new Mesh(ground, stone), water)
  const glass = new MeshBasicNodeMaterial()
  const sheen = sky(reflect(ray, vec3(0, 1, 0)))
  glass.colorNode = mix(color(0x88a5a8), sheen, ray.y.abs().oneMinus().pow(5).mul(0.7).add(0.16)).mul(shade)
  const slide = new Mesh(new BoxGeometry(0.055, 0.001, 0.075), glass)
  slide.position.copy(landing.Glass)
  slide.position.y -= 0.0005
  scene.add(slide)
  const dropMaterial = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  // Retire the prototype lens as it flattens. Otherwise the whole disc
  // catches the lab panel at grazing incidence just before it disappears.
  dropMaterial.opacityNode = smoothstep(0, 1, beadScaleY)
  const sphere = new SphereGeometry(1, 96, 64)
  const drop = new Mesh(sphere, dropMaterial)

  // Project downward rays onto a local flat target. Blur the transition at
  // the horizon where an infinite plane would amplify tiny changes in angle.
  const targetHeight = uniform(0)
  function surroundings(origin: typeof positionWorld, direction: typeof reflected) {
    const travel = origin.y.sub(targetHeight).div(direction.y.negate().max(0.05))
    const hit = origin.xz.add(direction.xz.mul(travel))
    const rock = texture(maps.grain, hit.mul(stoneFrequency).add(0.5)).r
    const floor = mix(color(0x887963).mul(rock), color(0x76858a), lab)
    const water = sky(reflect(direction, vec3(0, 1, 0))).mul(0.72)
    const groundLight = mix(floor, water, smoothstep(-0.01, 0.01, hit.x))
    return mix(groundLight, sky(direction), smoothstep(-0.05, 0.05, direction.y))
  }

  // Trace the chord in unit sphere coordinates. Transform both surface
  // normals by the inverse axes so refraction follows the moving ellipsoid.
  const axes = uniform(drop.scale)
  const ior = 1.333
  function lens(entry: typeof ray) {
    const outward = entry.div(axes).normalize()
    const inside = refract(ray, outward, 1 / ior)
    const chord = inside.div(axes).normalize()
    const exit = entry.sub(chord.mul(entry.dot(chord).mul(2)))
    const inward = exit.div(axes).normalize().negate()
    const transmitted = refract(inside, inward, ior)
    const reflectedLight = surroundings(positionWorld, reflect(ray, outward))
    const transmittedLight = surroundings(dropCenter.add(exit.mul(axes)), transmitted)
    const fresnel = ray.dot(outward).add(1).clamp().pow(5).mul(0.98).add(0.02)
    const escape = smoothstep(0.66, 0.69, inside.dot(inward).negate())
    return mix(reflectedLight, transmittedLight, fresnel.oneMinus().mul(escape))
  }
  function glint(direction: typeof reflected) {
    const sunlight = smoothstep(0.965, 1, direction.dot(vec3(sun.position.clone().normalize()))).pow(3)
    const softbox = smoothstep(0.94, 1, direction.dot(vec3(-0.45, 0.6, 0.66).normalize()))
    return mix(sunlight, softbox, lab)
  }
  const entry = positionGeometry.normalize()
  dropMaterial.colorNode = lens(entry).add(glint(reflect(ray, entry.div(axes).normalize())))
  scene.add(drop)

  const bridgeMaterial = new MeshBasicNodeMaterial()
  const bridgeRay = reflect(ray, normalWorld)
  const reflection = surroundings(positionWorld, bridgeRay)
  const through = refract(ray, normalWorld, 1 / ior)
  const transmission = surroundings(positionWorld, through)
  const bridgeFresnel = ray.dot(normalWorld).add(1).clamp().pow(5).mul(0.98).add(0.02)
  // A vertical strip light keeps the nearly cylindrical throat legible
  // when both reflected and transmitted rays sample the plain backdrop.
  const strip = smoothstep(0.78, 1, bridgeRay.x.abs()).mul(lab).mul(0.32)
  bridgeMaterial.colorNode = mix(transmission, reflection, bridgeFresnel).add(strip)
  const source = createSource(maps.grain, maps.patches, bridgeMaterial)
  scene.add(source.group)
  const film = createFilm(maps.grainAt)
  const filmMaterial = new MeshBasicNodeMaterial()
  // The sheet refracts towards the slide. Use its actual moving normal
  // for both the reflected environment and the same light as in flight.
  const slideLight = mix(transmission, color(0x88a5a8), 0.35)
  const compression = uniform(0)
  const natural = uniform(0)
  const settled = uniform(0)
  const incomingLight = lens(positionWorld.sub(dropCenter).div(axes).normalize())
  // A shallow film transmits the damp mineral texture underneath it.
  const stoneLight = mix(sample.mul(0.28), transmission, 0.18)
  const sheetLight = mix(mix(slideLight, stoneLight, stoneFilm), reflection, bridgeFresnel)
  // Refract to the same mineral pattern as the ground, displaced by
  // the local depth. The canopy map is display-referred, so restore
  // some daylight contrast before mixing at the water surface.
  const thickness = positionWorld.y.sub(targetHeight).max(0)
  const path = thickness.div(through.y.negate().max(0.1))
  const floorUV = positionWorld.xz.add(through.xz.mul(path)).mul(stoneFrequency).add(0.5)
  // Keep the mineral contrast in short paths. At grazing angles the
  // sky dominates. Fade both mirror and glint at the thin outer edge.
  const clearView = smoothstep(0, 0.4, ray.y.abs()).mul(natural)
  const shallow = smoothstep(0, 0.005, path).oneMinus().mul(clearView)
  // Where the settled layer thins into the trace, restore the damp
  // mineral colour and let the rough surface break up the reflection.
  const fringe = smoothstep(0, beadRadius.mul(0.32), thickness).oneMinus().mul(settled)
  const floor = rockAt(floorUV).sample.mul(mix(mix(wetReflectance, 0.56, shallow), 0.34, fringe))
  const daylight = smoothstep(0, 0.25, bridgeRay.y).mul(lab.oneMinus())
  const skyGain = mix(2.7, 0.8, clearView)
  const reflectedSkyLight = reflection.mul(daylight.mul(skyGain).add(1))
  const sheenWeight = mix(1, smoothstep(0, beadRadius.mul(0.15), thickness), natural)
    .mul(fringe.mul(grain.add(0.5)).oneMinus().clamp())
  const waterLight = mix(floor, reflectedSkyLight, bridgeFresnel.mul(sheenWeight))
  const filmLight = mix(sheetLight, waterLight, recoilFilm)
  // The skirt sees the stone first. Keep the curved body above it
  // transmitting the canopy until it too becomes a shallow sheet.
  const thin = smoothstep(0.5, 1.25, thickness.div(axes.y)).oneMinus()
  const sheetWeight = mix(compression, smoothstep(0, 1, compression.mul(thin.add(1))), natural)
  filmMaterial.colorNode = mix(incomingLight, filmLight, sheetWeight).add(glint(bridgeRay).mul(sheenWeight))
  const layer = new Mesh(film.geometry, filmMaterial)
  scene.add(layer)

  const beads = createBeads(bridgeMaterial)
  beads.group.position.copy(landing.Glass)
  scene.add(beads.group)
  function placeDrop(surface: Surface, time: number, release: Release,
    { wetting, depth, rough, reduced, direction, stone }: {
      stone: StoneSample
      wetting: Wetting, depth: number, rough: boolean, reduced: boolean, direction: number
    }) {
    const { sample, contact, formation } = release
    const onStone = surface === 'Stone'
    targetHeight.value = landing[surface].y
    const age = Math.max(0, Math.round((time - contact) * 1e6) / 1e6)
    const recoil = onStone && (stone === 'Natural' || stone === 'Repellent')
    const response = recoil && time >= contact ? stoneProfile(release, age, stone === 'Repellent') : undefined
    traceScale.value = 0
    const feed = formation?.sample(time, response?.airborne)
    const pendant = feed?.pendant
    source.group.position.copy(landing[surface])
    source.group.position.y += formation?.elevation ?? release.height + release.initialRadius * 2
    sourceCenter.copy(source.group.position)
    sourceCenter.y -= 0.004
    source.update(feed)
    drop.geometry = pendant ? source.cap : sphere
    const flight = pendant ?? sample(time)
    const { horizontal, vertical, speed } = flight
    const gap = response?.gap ?? flight.gap
    const halfWidth = pendant && pendant.depth < vertical ? pendant.neck : horizontal
    beadRadius.value = halfWidth
    const limestone = surface === 'Limestone'
    recoilFilm.value = recoil ? 1 : 0
    stoneFilm.value = limestone || recoil ? 1 : 0
    const uptake = limestone && time >= contact ? limestoneDeposit(release, age) : undefined
    slide.visible = surface === 'Glass'
    const impact = surface === 'Puddle' && depth ? basinImpact(release, depth, age) : undefined
    const basin = impact && { ...impact, transfer: time >= contact ? release.volume : 0,
      amplitude: age > 0 ? pool.update(impact) : 0 }
    bed.value = basin ? -depth : -stoneHeight
    water.geometry = basin && age > 0 ? pool.geometry : calm
    const breakup = slide.visible ? glassBreakup(release, wetting, rough, age, direction,
      (t, volume) => film.sample(release, t, wetting, volume)) : undefined
    beads.update(breakup, reduced)
    const incoming = { gap, speed, feed, uptake, basin, breakup, response, width: 2 * halfWidth,
      height: pendant?.bottom ?? 2 * vertical,
      volume: feed?.airborne ?? 4 * Math.PI * horizontal ** 2 * vertical / 3 }
    const shapeTime = response?.shapeTime ?? age
    const useFilm = slide.visible || limestone || recoil
    layer.visible = useFilm && shapeTime > 0
    if (layer.visible) {
      layer.position.copy(landing[surface])
      const deposit = film.sample(release, shapeTime, response ?? (limestone ? 'Limestone' : wetting),
        uptake?.retained ?? breakup?.parent ?? release.volume)
      layer.visible = deposit.volume > 0
      drop.visible = false
      drop.scale.set(horizontal, vertical, horizontal)
      compression.value = deposit.compression
      natural.value = response && stone === 'Natural' ? 1 : 0
      settled.value = response?.settled ?? 0
      if (response) {
        // Follow the collapsing pole on stone. The coated drop keeps
        // its original transition back to the flight lens at lift-off.
        const collapse = (1 - deposit.height / (2 * vertical)) / 0.74
        compression.value = stone === 'Repellent' ? response.sheet : response.sheet + (1 - response.sheet) * collapse
        drop.scale.set(deposit.width / 2, deposit.height / 2, deposit.width / 2)
      }
      dropCenter.value.copy(landing[surface])
      dropCenter.value.y += deposit.height / 2
      trackingCenter.copy(dropCenter.value)
      // A thin advancing rim casts much less shadow than a sphere of that radius.
      beadRadius.value = response ? horizontal : deposit.width / 2
      beadScaleY.value = response ? Math.min(1, deposit.height / (2 * vertical))
        : Math.min(1, deposit.height * 2 / deposit.width)
      contactWeight.value = wetRadius.value = rippleStrength.value = 0
      if (uptake) wetRadius.value = deposit.footprint * (0.54 + 0.17 * Math.sqrt(uptake.absorbed / release.volume))
      if (response) wetRadius.value = response.wetRadius
      if (response && deposit.traceEdge) traceScale.value = trace.scale(response.pinnedRadius, deposit.traceEdge)
      return { ...incoming, volume: 0, deposit }
    }
    const soaking = onStone && !recoil && time >= contact
    const progress = soaking ? Math.min(1, age / absorptionTime) : 0
    const original = release.diameter === prototypeRelease.diameter && !release.drag &&
      !release.elongation && !release.initialSpeed && release.height === prototypeRelease.height
    // Keep the crown moving at the incident speed, then ease its descent.
    // The opaque surface clips the ellipsoid into a cap. The cut grows
    // from the lower pole to its equator over one radius transit time.
    const decay = original || !shapeTime ? 0 : Math.max(0, speed / (2 * vertical) - 1 / compressionTime)
    const remaining = Math.max(0, compressionTime - shapeTime)
    const thickness = shapeTime > 0 ? remaining / compressionTime * Math.exp(-decay * shapeTime) : 1
    const radius = original ? horizontal : horizontal * (1 + 0.5 * (1 - thickness))
    const cut = original || !shapeTime ? 0 : Math.min(1, shapeTime * speed / vertical)
    const axis = 2 * vertical * thickness / (2 - cut)
    contactRadius.value = radius * Math.sqrt(cut * (2 - cut))
    contactWeight.value = basin ? 0 : Math.min(1, 2 * cut) * thickness
    beadScaleY.value = thickness
    drop.visible = thickness > 1e-6 && vertical > 0
    drop.scale.set(radius, axis, radius)
    drop.position.copy(landing[surface])
    drop.position.y += gap + axis * (1 - cut)
    if (basin && age > 0) {
      drop.position.y -= basin.cavity
      beadScaleY.value *= 1 - Math.min(1, age * speed / release.diameter)
      drop.visible = beadScaleY.value > 0
    }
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
    rippleStrength.value = surface === 'Puddle' && !basin && time >= contact ? -0.105 / (1 + age * 3) : 0
    wetRadius.value = soaking ? (0.009 + 0.004 * Math.sqrt(progress)) * onset : 0
    if (useFilm && time >= contact && !response?.airborne) {
      return { ...incoming, volume: 0, deposit: { width: incoming.width, height: incoming.height,
        footprint: 0, volume: release.volume } }
    }
    return { ...incoming, volume: basin?.transfer ? 0 : incoming.volume, deposit: undefined }
  }
  return { scene, camera, frame, fitFall, landing, dropCenter: trackingCenter, sourceCenter, placeDrop, setLaboratory }
}
