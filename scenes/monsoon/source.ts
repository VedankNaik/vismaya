import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial,
  type Texture } from 'three/webgpu'
import { color, mix, positionWorld, smoothstep, texture } from 'three/tsl'
import type { Release } from './formation'

export function createSource(grain: Texture, patches: Texture, water: MeshBasicNodeMaterial) {
  const group = new Group()
  const steel = new MeshStandardNodeMaterial({ color: 0xb2c4c8, roughness: 0.24 })
  const nozzle = new Mesh(new CylinderGeometry(1, 1, 1, 96), steel)
  nozzle.position.y = 0.01

  // A chipped lip with a short flat underside at the wet footprint.
  const tile = new BoxGeometry(0.042, 0.007, 0.026, 96, 12, 48).translate(0, 0.0035, -0.011)
  const vertices = tile.getAttribute('position')
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i)
    const y = vertices.getY(i)
    const z = vertices.getZ(i)
    const chip = Math.sin(x * 2640 + y * 1640) * Math.sin(x * 970 + z * 800)
    const relief = Math.min(1, Math.max(0, (Math.hypot(x, z) - 0.0016) * 800))
    vertices.setY(i, y + Math.max(0, -z - 0.002) * 0.2 + relief * chip * 0.00024)
    vertices.setZ(i, z + chip * 0.00028 - 0.7 * Math.max(0, 0.00045 - y))
  }
  tile.computeVertexNormals()
  const clay = new MeshStandardNodeMaterial({ roughness: 0.96 })
  const uv = positionWorld.xy.add(positionWorld.zx.mul(0.65)).mul(38)
  const grit = texture(grain, uv).r
  const stain = texture(patches, uv.mul(0.36)).r
  const fired = mix(color(0x542214), color(0xe28b55), smoothstep(0.24, 0.78, grit))
  clay.colorNode = mix(fired, color(0x302f1c), smoothstep(0.42, 0.7, stain).mul(0.8))
  const edge = new Mesh(tile, clay)

  // Reuse the same open rings for the column, thinning bridge and residue.
  const rings = new CylinderGeometry(1, 1, 1, 96, 48, true)
  const bridge = new Mesh(rings, water)
  const points = rings.getAttribute('position')
  const uvRing = rings.getAttribute('uv')
  group.add(nozzle, edge, bridge)

  function update(formation: Release['formation'], time: number, pendant?: ReturnType<NonNullable<Release['formation']>['profile']>) {
    group.visible = !!formation
    if (!formation) return
    const { radius, source, end, detach, onset } = formation
    nozzle.visible = source === 'Dispenser'
    nozzle.scale.set(radius, 0.02, radius)
    edge.visible = !nozzle.visible
    bridge.visible = time > 0
    // Retract to a rounded cap after pinch-off. Integral of (1-u)^p is
    // 1/(p+1), so shortening as p falls from 4 to 1 conserves the residue.
    const power = 4 - 3 * Math.min(1, Math.max(0, (time - detach) * 2 / (detach - onset)))
    const length = pendant?.length ?? end.length * (power + 1) / 5
    const neck = pendant?.neck ?? 0
    for (let i = 0; i < points.count; i++) {
      const v = uvRing.getY(i)
      const angle = uvRing.getX(i) * 2 * Math.PI
      const r = Math.sqrt(neck ** 2 + (radius ** 2 - neck ** 2) * v ** power)
      points.setXYZ(i, r * Math.sin(angle), length * (v - 1), r * Math.cos(angle))
    }
    points.needsUpdate = true
    rings.computeVertexNormals()
    rings.computeBoundingSphere()
  }
  return { group, update }
}
