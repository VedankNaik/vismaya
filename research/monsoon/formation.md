# Experiment A · One pendant drop

Local review of [#14](https://github.com/VedankNaik/vismaya/issues/14), 21 December 2026. The rate sweep used `01a057f`. At `b222fac` the cap mesh follows the rim even during initial filling. Both sources reproduced the 50 µL/s readings on that revision. Follow the [studio walkthrough](../../apps/studio/README.md#watch-a-pendant-drop-form) with seed 1, still air, Stone, a stationary edge 120 mm above the target and the default preview. Start each comparison dry. The interval measures the first release from empty. A second drip would start with residue.

## Physical assumptions

Use the [room-temperature water values](single-drop.md) from the flight experiment, ρ = 998 kg/m³, σ = 0.0728 N/m, μ = 0.001 Pa·s and g = 9.81 m/s². The feed supplies Q = 10–100 µL/s until separation. Both sources use the same [axisymmetric approximation](../../scenes/monsoon/formation.ts).

1. The pendant volume grows as Qt. Necking begins when its weight reaches η 2πaσ, a reduced [Tate force balance](https://www.scielo.br/j/rbef/a/k5JHJPk8B5zyLQJKwnxcvNf/?format=html&lang=en). The vertical pinning fraction η represents adhesion and imperfect support. The dispenser uses the reference radius a = 2 mm and assumes η = 0.70. For the weathered tile, a = 1.55 mm represents one pinned patch under the lip and η = 0.62. Both fractions and the tile footprint are unmeasured. The threshold varies linearly with either input. Chips affect appearance only. Wetting history, absorption, asymmetric pinning and runoff remain unresolved.
2. Let T = √(ρa³/σ). Use two T for thinning, with neck radius a(1 − u)^(2/3) at fractional progress u. The exponent follows the inertial limit in [Viscous Effects on Inertial Drop Formation, Eq. 1](https://people.maths.bris.ac.uk/~majge/PhysRevLett.121.254501.pdf#page=1). The duration and prefactor are estimates. The paper shows sensitivity to viscosity and initial conditions. We omit viscous corrections during pinch-off and include damping in flight.
3. The bridge grows to a/4 during filling, then extends by gΔt²/2. Its squared radius at fractional depth x is n² + (a² − n²)(1 − x)⁴ for throat radius n. Integrating gives volume πL(a² + 4n²)/5 at length L. The remaining water fills a spheroidal cap cut at radius n. A smooth rise to 0.09 times the Bond number ρga²/σ sets the fractional vertical stretch, an assumed small deformation with zero final stretch rate.
4. At pinch-off the cap becomes a complete ellipsoid. Its volume, lower pole, center speed (last 1 µs of cap centroid motion) and stretch initialize [free fall](../../scenes/monsoon/flight.ts). The entire bridge remains attached. Its power decreases from 4 to 1 over T while its length scales with power plus one, conserving residue. There are no satellite drops. At contact the target receives the free volume once. The later visual response does not resolve how that water spreads.

## Measurements

Playwright read the Inspector at **Detach**. Times round up to the next microsecond. Volumes round independently to 0.01 µL and diameters to 0.001 mm.

| Source | Q (µL/s) | Interval (ms) | Equivalent diameter (mm) | Supplied (µL) | Released (µL) | Residue (µL) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Dispenser | 25 | 2637.319 | 4.837 | 65.93 | 59.27 | 6.66 |
| Dispenser | 50 | 1329.132 | 4.852 | 66.46 | 59.79 | 6.66 |
| Dispenser | 100 | 675.039 | 4.880 | 67.50 | 60.84 | 6.66 |
| Tile | 25 | 1810.244 | 4.352 | 45.26 | 43.16 | 2.10 |
| Tile | 50 | 912.267 | 4.364 | 45.61 | 43.52 | 2.10 |
| Tile | 100 | 463.279 | 4.388 | 46.33 | 44.23 | 2.10 |

Higher supply fills the source sooner and adds more water during thinning. The largest displayed discrepancy |supplied − released − residue| / supplied is 0.022%, within the 1% accounting target. This checks internal consistency. Matched measurements of release interval, size, speed and residue are unavailable. The dispenser predictions are **Approximated** and the tile predictions are **Experimental**.

## Silhouette

Compare **Source macro** at 50 µL/s, Lab, −11, −1, 0 and +10 ms from separation. In [Fig. 1, upper row](https://people.maths.bris.ac.uk/~majge/PhysRevLett.121.254501.pdf#page=1) water hangs from a 2 mm radius faucet. The third frame at 0.0933 T corresponds to about 0.98 ms before pinch-off. At 200 dpi the 2 mm bar spans about 50 pixels. The neck spans roughly 11 ± 2 pixels (0.44 ± 0.08 mm). At −1 ms the dispenser reports 0.526 mm, about 20% wider than that estimate. The paper used slow feeding and 0.072 N/m. Exact flow and attachment conditions differ or are unknown.

Local stills show the broad shoulder narrowing into a short filament above a rounded bulb. The model has a sharper join and a shorter filament than the photograph. The last frames lack the observed crown indentation and fine thread recoil. The bridge uses single-interface refraction while the bulb retains the flight lens, leaving a visible shading seam. In daylight, orbit right and down from the source view to inspect the chipped lip and canopy reflection. The lip can obscure the attachment. These observations await creator review.

## Functional and performance checks

Playwright stepped through detachment and contact, compared the rendered neck and clear gap against the empty tile, replayed at 1× and 1/16×, changed feed, rejected an excessive rate and cancelled back to the applied prescribed fall. The underside view at 10 ms now shows the cap covering the nozzle at 10 µL/s. Top-down frames the target below the source so the landing remains visible. Seeking samples the profile directly with 32 bisections per cap and no history. The mesh reuses 96 × 48 bridge segments and a 96 × 64 cap. Flight retains the 2,500-step limit. There is no queued solver work after cancellation.

Windows, Intel Iris Xe, muted headless playback, 1280 × 720, Lab, Source macro, Inspector open, 50 µL/s. Start 10 ms before separation at 1/100× and sample the frame interval after 3.5 s wall time. For the prescribed control start at release. These individual samples include browser scheduling. No quality changes were applied.

| Browser | 4.7 mm control at `b222fac` | Tile at `01a057f` → `b222fac` | Dispenser at `01a057f` → `b222fac` |
| --- | ---: | ---: | ---: |
| Chrome 159 WebGPU | 16.7 ms | 16.7 → 16.7 ms | 16.7 → 16.7 ms |
| Chromium 160 WebGL 2 | 106.7 ms | 140.0 → 130.0 ms | 123.3 → 116.7 ms |

As in the [earlier studio checks](../../apps/studio/README.md#checks), the fallback misses the 33.3 ms target. Step through the last millisecond there. The prior Tracking view follows the drop and has a different workload from Source macro.
