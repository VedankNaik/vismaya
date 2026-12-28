# Stone impact and recoil

[Creator feedback on first contact](https://github.com/VedankNaik/vismaya/issues/33) returned the stone preview for rework during [01D](https://github.com/VedankNaik/vismaya/issues/21). In the original 8 mm preview, the nominal wet diameter jumped to 18 mm at contact. The bead faded within 25 ms. Choose **Original preview** for that behavior. Existing JSON with material.stone set to `Stone` still selects it.

The [next review](https://github.com/VedankNaik/vismaya/issues/35) found that the recoil looked like jelly. At `9b6cc88` the 18 mm footprint contracted to 8.865 mm at +38 ms, then widened again. The shader restored a spherical reflection as the whole cap rose. The revised model keeps a shallow layer on the stone and concentrates the return motion near the centre. Use the previous revision to reproduce its exact motion.

[Bergeron and Quéré, Water droplets make an impact](https://physicsworld.com/a/water-droplets-make-an-impact/) separate rapid spreading from surface-tension-driven contraction. A sufficiently water-repellent surface can allow the drop to leave. The article's small drops and surface treatments do not establish a contact duration or restitution for our stone. Both new choices are **Experimental**. The [Savonnières reference](limestone.md) remains the separate uptake experiment.

## Model

- Use the same incoming ellipsoid on both samples. With horizontal radius a, vertical radius b and impact speed U, its pole has curvature radius R = a²/b. Descending a distance Ut through a plane gives contact radius squared a²(2Ut/b − (Ut/b)²). Match the leading term 2RUt. This geometric estimate omits air cushioning and the dynamics of the contact line.
- Use diameter D and Weber number We = ρU²D/σ. The peak diameter M is D times 0.72 We^¼ bounded between 1.65 and 2.25 diameters. Time to peak T = M²/(4RU), rounded to a microsecond, gives that initial slope for diameter M√(p(2−p)) at p = t/T. Distribute the radial extension from the skirt towards the equator. Scale the swept mesh vertically to retain the volume, accounting for the polygonal cross section.
- **Uncoated stone** lets the edge retreat once to 91% of M over an interval τ equal to 0.37 of the incoming free-drop mode period. The grain sampled around the widest circle perturbs the outline. The film tapers at the edge and a raised rim moves inward. At x intervals after peak spread its centre is at 0.8(1 − x^1.3) times the current radius. A mirrored ridge keeps the slope level on the axis. This pair merges at x = 1, travels outward and dissipates. Two smaller waves perturb the reflection. A damp mark remains where the water receded. Hold at +100 ms.
- **Water-repellent coating** retracts the contact line over the same interval τ while the ridge moves inward. For remaining fraction q, sample the spreading radius at Tq² + eτq(1−q). Set e to the smaller of 0.32 and 1.5T/τ to keep the shape time monotone. Leave at eU and follow a gravity-only arc for 2eU/g, rounded to a microsecond. Hold at the next touch. The incoming axes stay fixed during this hop. The inspector keeps the first impact speed. The airborne volume leaves the surface ledger until return.

The limits on width, timing, rim shape, damping and restitution are visual choices. The controls allow prescribed releases from 1 to 8 mm and the existing pendant sources. The model assumes an intact drop for all of them. It cannot predict splashing, absorption, adhesion thresholds or subsequent bounces. There is no matched measurement, uncertainty estimate or independent physical error bound for these two responses.

## Reproduce

Use seed 1, daylight and Reset. The 8 mm sphere starts from rest 110.3625 mm above the surface without drag. Contact is at 150 ms and 1.4715 m/s. Compare **Surface-level** with **Macro** on mute, at 1× and 1/16×. Step at 0.05 ms across contact and use **Peak spread**. Use **Tracking** to keep the coated drop visible through its apex.

| Time from touch | Uncoated contact diameter | Upper surface | Coated gap |
| --- | --- | --- | --- |
| 0 ms | 0 mm | 8.000 mm | 0 mm |
| +0.05 ms | 1.533 mm | 7.927 mm | 0 mm |
| +1 ms | 6.736 mm | 6.777 mm | 0 mm |
| +13.761 ms | 17.994 mm | 1.808 mm | 0 mm |
| +38 ms | 16.375 mm | 5.265 mm | 0 mm |
| +87 ms | 16.374 mm | 1.815 mm | 11.297 mm |

**Quantitative check.** These are inspector samples at 0.001 mm display resolution. The upper surface is the highest point, which can be on the rim. For the grain-dependent outline, integrate the signed triangle projections, rescale the heights to conserve volume, then measure the corrected triangles again to obtain the equal-area diameter and retained water. The inspector reports 268.083 µL at contact, peak and recoil, matching the release within 0.001 µL. The coating lifts at +38.107 ms and returns at +134.107 ms.

**Functional check.** The browser tests compare the shadow before contact with the first wet frame, measure the upper silhouette during recoil, step backward, and save and restore the coated drop in flight. Reset selects uncoated stone. The original first-frame darkening test runs on its explicit preview.

**Visual check.** Muted Surface-level and Macro replays at 1× and 1/16× gave matching upper heights at +16, +32 and +48 ms (1.863, 3.059 and 2.119 mm). From the side the rim hides the shallow centre, then a crest rises inside the wide base. In Macro, the smaller waves cross the reflection and displace the view of the mineral grain. The shader uses the local normals, a single refraction onto flat stone and a daylight contrast adjustment. The radial wave shapes remain simplified. At 1× a display can skip the entire outward phase. Creator approval remains open.

## Frame intervals after the recoil revision

The 28 December 2026 run used the protocol below. Chrome 159 WebGPU averaged 16.7 ms on Original preview, uncoated stone and coating (181 intervals each). Chromium 160 WebGL 2 averaged 93.9, 131.9 and 146.2 ms (33, 24 and 22 intervals). The fallback still misses the 33.3 ms target. Compare samples within each run because browser scheduling varied between sessions. Uncoated stone reuses a grain outline per release and peak radius. The CPU integrates the triangles twice per sample during pinning. The render pass count and mesh resolution are unchanged.

### Previous preview at 9b6cc88

On 24 December 2026, compare the original and new responses in the same build on Windows, Intel Iris Xe, headless at 1280 × 720. Use Surface-level, Full detail, daylight, seed 1 and the same 8 mm fall. Start at Contact at 1/100× and sample consecutive animation frame timestamps from +4 to +34 ms. Values are mean intervals in milliseconds, with sample counts in parentheses.

| Browser and backend | Original preview | Uncoated stone | Coating |
| --- | --- | --- | --- |
| Chrome 159 WebGPU | 16.7 (180) | 16.7 (181) | 16.7 (181) |
| Chromium 160 WebGL 2 | 204.2 (16) | 277.8 (12) | 228.6 (14) |

Only WebGPU met the 33.3 ms target in this sample. The fallback's short sample includes a 483 ms interval on uncoated stone. These observations include browser scheduling and cannot isolate GPU time. There is one active drop, one 96 × 64 film updated in place and at most one hop. There is no quality reduction, extra render pass or simulation history to replay on a seek.
