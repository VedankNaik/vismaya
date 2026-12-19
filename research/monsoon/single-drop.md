# Single-drop realism for Monsoon

Research for [Phase 01](https://github.com/VedankNaik/vismaya/issues/1) · 19 December 2026 · Studio revision `c6ceb9b`

For the [first three review milestones](../../docs/creations/001-monsoon.md#review-milestones), keep the approach identical over both targets. On dry porous stone, follow the **edge of the wet footprint** as the liquid above it settles. On water, follow the **moving rim and the depression inside it** as the reflected sky bends. Use first contact as zero for the experimental times below. The [playground](../../scenes/monsoon/scene.ts) reaches that point 150 ms after release.

## What the current shot actually represents

Use a **short drip** for the first close-up. Keep the existing 8 mm shot as a continuity check. For a physically scaled version, start with a 4.7 mm drip at the same height and bring the camera closer. Reserve cloud rain for a separate pass with an incoming velocity. The [current scene](../../scenes/monsoon/scene.ts#L98-L122) starts from rest. With gravity 9.81 m/s² and contact at 0.150 s, the initial gap is 110.36 mm and the ideal impact speed is 1.4715 m/s. The [basin floor](../../scenes/monsoon/scene.ts#L38-L50) sits 3 mm below the water plane at the seeded landing point. That is a geometric depth. The ripple shader does not simulate a liquid layer.

The rows below are calculations. Only the last row uses a measured rain speed, the 1 mm bin mean in [Bringi et al., §2.1 and Fig. 1](https://amt.copernicus.org/articles/11/1377/2018/). It illustrates one rain event. The 4.7 mm choice follows [Timusk’s drip experiment](https://thales.mit.edu/bush/wp-content/uploads/2022/09/Timusk_Applied_Optics_48_1212.pdf#page=3).

| Case | Diameter | Speed | Depth / diameter | We | Re | Time to travel one diameter | Width in view |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Current inspection drop | 8 mm | 1.47 m/s | 0.375 | 237 | 11,748 | 5.44 ms | 27 px |
| Proposed drip | 4.7 mm | 1.47 m/s | 0.64 | 140 | 6,902 | 3.19 ms | 16 px |
| Example rain | 1 mm | 3.8 m/s | 3.0 | 198 | 3,792 | 0.26 ms | 3 px |

Use diameter `D`, impact speed `U` and depth `h`. The Weber number `We = ρU²D/σ` compares inertia with surface tension. The Reynolds number `Re = ρUD/μ` compares inertia with viscosity. I used [Rajendran et al.’s definitions and water properties, p. 2 and Table 1](https://arxiv.org/pdf/2310.02526#page=2) with ρ = 998 kg/m³, σ = 0.0728 N/m and μ = 0.001 Pa·s. Compare all three of We, Re and h/D before borrowing a splash. The time column is `D/U`, a scale for the early motion. Width is the projected horizontal diameter at puddle contact in the [1280 × 720 comparison camera](../../scenes/monsoon/scene.ts#L21-L32), rounded to pixels. A 1 px change is already about 6% of the proposed drip’s width. Judge deformation in close-up.

**Timing is the first bottleneck.** [Step forward](../../apps/studio/src/playback.ts#L49-L62) advances 8.33 ms even at 1/16×. Each estimate of D/U is shorter than one step. Add a fine inspection step of 0.5 ms around contact for the two drips and display time to that precision. Use 0.05 ms if inspecting the example rain at that scale. Keep these sampling intervals independent of the display frame rate.

## Flight from a drip

Read [Timusk, Fig. 2](https://thales.mit.edu/bush/wp-content/uploads/2022/09/Timusk_Applied_Optics_48_1212.pdf#page=3) down each column. The strobe exposures are 10 ms apart. A 4.7 ± 0.4 mm faucet drop starts vertically elongated as the neck breaks, passes through round, flattens and returns to elongated in about 30 ms. The measured excursion is about 10% of the diameter **peak to peak**. The especially bright edge appears during flattening at the lighting angles in [Fig. 1](https://thales.mit.edu/bush/wp-content/uploads/2022/09/Timusk_Applied_Optics_48_1212.pdf#page=2). Let the changing curvature move the highlight as the camera orbits.

For an 8 mm drop, [Timusk’s small-oscillation equation (2)](https://thales.mit.edu/bush/wp-content/uploads/2022/09/Timusk_Applied_Optics_48_1212.pdf#page=2) gives `T = 2π√(ρR³ / 8σ) ≈ 66 ms` with radius 4 mm and [water properties from Table 1](https://arxiv.org/pdf/2310.02526#page=26). That leaves room for just over two cycles in the 11 cm fall. A first trial for a freshly detached drip (T ≈ 30 ms at 4.7 mm) could use vertical scale `s = 1 + 0.05 cos(2πt/T)` from release and horizontal scales `1/√s` to preserve volume. Check contact against the changing lower pole. The amplitude and starting phase are artistic choices here. Timusk’s faucet supplies an initial velocity and neck deformation that [the release from rest](../../scenes/monsoon/scene.ts) leaves unspecified.

## Dry porous stone

Use Savonnières limestone as a documented proxy while gathering separate measurements for weathered laterite. [Lee, Fig. 10.3](https://www.research-collection.ethz.ch/server/api/core/bitstreams/d63df231-e7c7-4bf7-b0b6-406130571549/content#page=141) compares 2 mm water drops at 1 m/s. On steel the footprint contracts after maximum spread. On limestone the contact line holds while the contact angle falls and oscillates. For recoil, bring water inward from the raised rim and let the cap settle over a fixed, grain-dependent outline.

Step through [Lee, Fig. 11.1a–c](https://www.research-collection.ethz.ch/server/api/core/bitstreams/d63df231-e7c7-4bf7-b0b6-406130571549/content#page=158) and the [published observations](https://doi.org/10.1016/j.jcis.2016.03.002). At 0.5 and 1 m/s, look for maximum spread around **3 ms**, a moving profile over pinned edges at **10 ms**, and a rounded cap around **100 ms**. At 3 m/s, fragments settle into smaller caps. These speeds bracket examples of deposition and splash. The larger playground drop needs its own timing and splash decision.

Keep a glossy remnant over the dark mark when the [100 ms post-contact stone preview](../../scenes/monsoon/scene.ts) ends. [Lee, Fig. 10.7](https://www.research-collection.ethz.ch/server/api/core/bitstreams/d63df231-e7c7-4bf7-b0b6-406130571549/content#page=147) puts most capillary uptake after 100 ms on Savonnières and Meule, with earlier volume estimates limited by motion. [Neutron images, Fig. 2a](https://www.kns.org/files/pre_paper/35/16S-183%EC%9D%B4%EC%9E%AC%EB%B4%89.pdf#page=2) show a 4.3 mg drop at 0.5 m/s still feeding the stone at 3 s and moisture redistributing inside it at 18 and 30 s. Those images measure subsurface water. The visible stain’s darkness needs separate judgment.

For a roughness comparison, [Quetzeri-Santiago et al., Fig. 1 and supplementary Movies 1–2](https://www.nature.com/articles/s41598-019-51490-5#Fig1) show 2.4 mm water drops at 2.05 m/s, recorded at 23,004 fps. Only the water-repellent coated 120-grit glass splashes in that comparison. The smooth coated glass and both uncoated samples retain the drop. Keep surface wetting and roughness as separate inputs when deciding whether to emit droplets.

## Shallow water

Start with the 3 mm water depth at the landing site. [Van Hinsberg et al., Figs. 6 and 8](https://www.ilasseurope.org/ICLASS/ILASS2007/Full%20text/Texts/ILASSPaperVanHinsberg.pdf#page=4) measured craters from 2.97 mm water drops. At 1.7 m/s, the 1.5 mm pool produced nearly vertical crater walls, the 3 mm pool straightened near maximum width and the 6 mm pool showed a rounded bowl. For a shallow puddle, limit the depression at the bed, let it widen, then refill. Give the raised rim its own collapse time because the bed can delay cavity retraction [as observed by Naidu et al.](https://doi.org/10.1103/PhysRevFluids.10.023603). For the first pass, let the refilling surface bulge slightly above rest, then settle. Reserve a tall central jet and any detached bead for a matched depth and speed reference.

For a film about one tenth of a drop diameter deep (0.8 mm for the current drop), compare [Rajendran et al., Fig. 5a](https://arxiv.org/pdf/2310.02526#page=22) and [5b–d](https://arxiv.org/pdf/2310.02526#page=23). Times refer to the water experiments.

| Panel | Diameter, speed, Weber number | Motion to inspect |
| --- | --- | --- |
| d | 5.2 mm, 1.1 m/s, 86 | Slight rim undulations by 10 ms. The rim settles intact. |
| c | 3.6 mm, 2.2 m/s, 239 | Waves at 2 ms grow into attached fingers. Use the 8 ms frame for their silhouette. |
| b | 3.6 mm, 2.5 m/s, 308 | Fingers pinch off secondary drops around 12 ms. |
| a | 4.6 mm, 2.2 m/s, 305 | Fine ejecta are already breaking away by 2 ms. |

Use panel c as a test of an attached rim. Its Weber number is close to the 8 mm playground case, but the film is proportionally much shallower and the Reynolds number is lower. The measurements do not establish whether our puddle ejects a secondary drop. [The authors’ Fig. 4a](https://arxiv.org/pdf/2310.02526#page=22) shows why extrapolating a splash threshold to larger drops is uncertain. For the first instant of contact, compare Sykes et al.’s [thin layer video](https://static.cambridge.org/content/id/urn:cambridge.org:id:article:S0022112023006225/resource/name/S0022112023006225sup001.mp4) and [deeper layer video](https://static.cambridge.org/content/id/urn:cambridge.org:id:article:S0022112023006225/resource/name/S0022112023006225sup003.mp4). Watch where the sheet leaves the drop in [Fig. 3a and 3c](https://doi.org/10.1017/jfm.2023.622). Both use ethanol at Weber number 345, with depth ratios 0.10 and 0.32. Use these clips only to study the sheet’s attachment.

**Paired footage and simulation.** Bagheri et al. publish a [0.4 mm film experiment](https://tudatalib.ulb.tu-darmstadt.de/server/api/core/bitstreams/8486bab9-8cb3-439a-ba62-dfe913027555/content), the [matching split-screen simulation](https://tudatalib.ulb.tu-darmstadt.de/server/api/core/bitstreams/2053bb36-2159-47d0-958b-d536b35ae82f/content) and a [0.5 mm experiment](https://tudatalib.ulb.tu-darmstadt.de/server/api/core/bitstreams/c6ace5f2-2d8a-4b14-9894-5846ecf0f4b5/content). Their [dataset guide, §§3–4](https://tudatalib.ulb.tu-darmstadt.de/server/api/core/bitstreams/b9bf29dd-b6ad-4ed5-abb8-185167b45070/content) aligns time zero with impact and distinguishes measured crown dimensions from simulated sheet thickness. Use the [experimental curves and variability](https://tudatalib.ulb.tu-darmstadt.de/handle/tudatalib/5148) to practice matching a growing rim. Both films are much thinner than the playground basin.

## A real-time approach for this studio

Use one scene-time function for both the interactive and export paths, in line with the [shared scene](../../docs/adr/0001-shared-scene.md) and [repeatability](../../docs/adr/0002-repeatable-events.md) decisions. The following are prototype recommendations. No new rendering path has been benchmarked.

1. **Solve contact with the deformed drop.** Let the center follow the fall. Find the first time its height minus `R × s(t)` reaches the surface. To preserve the 0.150 s cue, solve for the starting height and check for earlier crossings. Use that contact time, point and surface for every response. The [current fixed radius and shrinking Y scale](../../scenes/monsoon/scene.ts#L98-L122) would otherwise leave a deformed drop hovering or penetrating.
2. **Make the moving shape drive the light.** Start with the scaled sphere and its transformed normals. In [Three.js TSL](https://threejs.org/docs/pages/TSL.html), reflect the view ray toward the environment, refract through the ellipsoid at entry and exit, and blend using Fresnel. [PBRT’s dielectric implementation](https://pbr-book.org/4ed/Reflection_Models/Specular_Reflection_and_Transmission) gives water an index near 1.333, or about 2% reflection at normal incidence in air. Sample the ground when rays point down and the canopy when they point up. Check against [MeshPhysicalNodeMaterial](https://threejs.org/docs/pages/MeshPhysicalNodeMaterial.html) with explicit IOR, thickness and transmission. Compare silhouette, moving glint and frame time. Neither shortcut promises the internal caustic in Timusk’s photos.
3. **Model the near impact in 3D.** On stone, animate a low cap and thicker rim over the irregular wet footprint. Let the center recover while the edge holds. Track the volume in the cap, spread film and absorbed fraction. On water, replace the flat center with a small, radially subdivided patch. Depress the center, push a rim out, then refill. Limit depth to the floor. Join height and slope smoothly to the surrounding water and mask the old plane inside the patch. Use a separate ring mesh only if the lip must curl over itself. [NodeMaterial](https://threejs.org/docs/pages/NodeMaterial.html) exposes local position and normal overrides. Feed the same displaced normal to the [custom reflection calculation](../../scenes/monsoon/scene.ts#L71-L89).
4. **Keep the existing ripple as the starting point.** For small waves in still water, [Eq. 3.8 with zero current](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/laboratory-study-of-the-effect-of-mean-water-current-on-the-evolution-of-young-wind-waves/7CFB2EB2322643C965ADF236D6B2CCC6) gives `ω² = (gk + σk³/ρ) tanh(kh)`, with `k = 2π/λ`. At 3 mm depth and the [current 12 mm wavelength](../../apps/studio/README.md), crest speed `ω/k` is about 0.229 m/s, close to the chosen 0.24 m/s. This estimate applies outside the strongly deformed center. If the rings look rigid, test a damped mix of 8, 12 and 18 mm wavelengths moving at 0.262, 0.229 and 0.204 m/s respectively. Keep the first disturbance local to contact.

[Finch’s water renderer](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) separates mesh motion from fine normal detail. [Tatarchuk’s rain renderer, §3.6.3](https://advances.realtimerendering.com/s2006/Chapter3-Artist-Directable_Real-Time_Rain_Rendering_in_City_Environments.pdf) reuses a filmed splash for many particles. Reserve that shortcut for distant showers. For a paused orbit, prioritize a readable 3D silhouette. If a fitted mesh fails, try baking radial profiles from a matched simulation and interpolating by scene time before considering a live fluid solver.

## Review the next prototype

- **Start with a side view and the comparison view.** Lock the seed, camera, light, diameter, approach speed and water depth. Mark first contact as zero. For the short drip, inspect −5, −1, 0, +0.5, +1, +3, +6, +10, +25, +50 and +100 ms, then the puddle at +250 ms. Also watch full speed and 1/16× muted. These are proposed inspection times. Measure the actual peaks separately.
- **Compare curves as well as stills.** Plot width/height in flight, footprint diameter and center height on stone, then crater depth, rim height and ring radius on water. Normalize lengths by D and early time by D/U. Watch a reflected edge bend and recover, following [Craeye et al.’s optical method](https://pure.tue.nl/ws/files/1414355/Metis133016.pdf#page=2). Record differences when the reference fluid, depth or speed changes.
- **Check continuity.** Use the [Playwright controls](../../tests/playground.spec.ts) to verify no early disturbance, no disappearing or doubled water at contact, stable pause, matched replay at both speeds and a clean reset. Compare silhouettes from a second angle once [camera controls](https://github.com/VedankNaik/vismaya/issues/5) land. Keep stills local. A visual reviewer should judge flicker, weight and material response.
- **Measure each added effect.** Record backend, resolution, revision and frame intervals before and after each change. The [existing samples](../../apps/studio/README.md) at 720p were 16.7 ms on Chrome WebGPU and 156.7–186.7 ms on headless WebGL 2. They describe different browser sessions. Test the [30 fps goal](../../docs/technical-plan.md) on the target laptop at 720p, or 33.3 ms per frame. Preserve stepping and contact timing when reducing detail.

## Measurement and approval record

These are **provisional project targets** agreed for [Phase 01](https://github.com/VedankNaik/vismaya/issues/1). They are proposed acceptance criteria. No new model has been validated by this note.

| Measurement | Initial target | How to compare |
| --- | ---: | --- |
| Water volume balance | ≤ 1% | Compare total input with all water still accounted for, including source residue, airborne liquid, surface film, absorption, basin transfer and tracked outflow. |
| Impact velocity | ≤ 2% | Compare speed just before contact at matched diameter and release conditions. |
| Oscillation frequency | ≤ 5% | Compare full cycles of the same shape mode over a stated interval. |
| Maximum spreading diameter | ≤ 10% | Use the same definition of width in both runs, such as the contact line or the outer rim. |
| Ripple speed | ≤ 10% | Follow the same crest between two radii before it meets the bank. |
| Crown height | ≤ 15% | Compare peak rim height from the same reference plane. |
| Rebound height | ≤ 15% | Identify the cap, jet or detached drop being tracked and compare its peak height. |
| Contact synchronization | ≤ 0.5 ms | Compare first geometric contact with first surface response in scene time. Bound the uncertainty by stepping across both onsets. |

Calculate absolute relative error as `100 × |model − reference| / |reference|` for a nonzero reference. For volume, divide the absolute imbalance by total supplied water including any initial drop. For a pre-existing bath, track only net transferred water so the large starting volume cannot hide a lost drop. Count each transfer once. When the reference is zero, report absolute error in physical units. Record an unexpected splash or missing rebound as an outcome mismatch. An unavailable measurement is an evidence gap.

For each [experiment A–E](../../docs/creations/001-monsoon.md#experiments), record the following in the [01D review](https://github.com/VedankNaik/vismaya/issues/20).

1. Identify the run, model version, revision, saved inputs, camera, seed, time range and quality profile. Cite the source figure or recording and note any difference in fluid, surface, velocity, depth or lighting.
2. State the equation, assumptions, parameter range and known failure conditions. Distinguish tuning data from independent checks. For each quantity, report the reference, prediction, units, sampling resolution, uncertainty, error, target and [validity classification](../../GLOSSARY.md#experiments-and-evidence). Document the reason for any revised tolerance.
3. Record functional, quantitative, visual and performance findings independently. Keep images and large captures local. Include reproduction instructions and the outcomes of cancellation, workload limits and fallback checks.
4. Record the creator's decision for each reviewed milestone and any accepted limitations or requested changes in [#21](https://github.com/VedankNaik/vismaya/issues/21). Approval applies to the reviewed revision. Future changes to the physical behavior need fresh evidence.
