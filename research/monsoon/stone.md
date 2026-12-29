# Stone impact and recoil

[Creator feedback on first contact](https://github.com/VedankNaik/vismaya/issues/33) returned the stone preview for rework during [01D](https://github.com/VedankNaik/vismaya/issues/21). In the original 8 mm preview, the nominal wet diameter jumped to 18 mm at contact. The bead faded within 25 ms. Choose **Original preview** for that behavior. Existing JSON with material.stone set to `Stone` still selects it.

The [next review](https://github.com/VedankNaik/vismaya/issues/35) found that the recoil looked like jelly. At `9b6cc88` the 18 mm footprint contracted to 8.865 mm at +38 ms, then widened again. At `d74d590` the footprint stayed broad, but the whole rim converged into a smooth 5.265 mm mound at +38 ms. The [follow-up](https://github.com/VedankNaik/vismaya/issues/37) replaces that motion on uncoated stone with dispersing waves. Use the corresponding revision to replay an earlier experiment exactly.

[Bergeron and Quéré, Water droplets make an impact](https://physicsworld.com/a/water-droplets-make-an-impact/) separate rapid spreading from surface-tension-driven contraction. A sufficiently water-repellent surface can allow the drop to leave. The article's small drops and surface treatments do not establish a contact duration or restitution for our stone. Both new choices are **Experimental**. The [Savonnières reference](limestone.md) remains the separate uptake experiment.

## Model

- Use the same incoming ellipsoid on both samples. With horizontal radius a, vertical radius b and impact speed U, its pole has curvature radius R = a²/b. Descending a distance Ut through a plane gives contact radius squared a²(2Ut/b − (Ut/b)²). Match the leading term 2RUt. This geometric estimate omits air cushioning and the dynamics of the contact line.
- Use diameter D and Weber number We = ρU²D/σ. Set the initial spread scale M to D times 0.72 We^¼ bounded between 1.65 and 2.25 diameters. Time to peak T = M²/(4RU), rounded to a microsecond, gives that initial slope for diameter M√(p(2−p)) at p = t/T. Distribute the radial extension from the skirt towards the equator.
- **Uncoated stone** spreads up to 14% farther between 0.13T and 0.68T as the incoming water feeds the sheet. The extra spread varies smoothly with M/D from zero at 1.65 to 14% at 2.25. The grain around the widest circle perturbs the outline. After T the nominal edge retreats once to 95.5% of the widest radius over an interval τ equal to 0.37 of the incoming free-drop mode period. Hold at +100 ms.
- **Water-repellent coating** retracts the contact line over the same interval τ while the ridge moves inward. For remaining fraction q, sample the spreading radius at Tq² + eτq(1−q). Set e to the smaller of 0.32 and 1.5T/τ to keep the shape time monotone. Leave at eU and follow a gravity-only arc for 2eU/g, rounded to a microsecond. Hold at the next touch. The incoming axes stay fixed during this hop. The inspector keeps the first impact speed. The airborne volume leaves the surface ledger until return.

The limits on width, timing, rim shape, damping and restitution are visual choices. The controls allow prescribed releases from 1 to 8 mm and the existing pendant sources. The model assumes an intact drop for all of them. It cannot predict splashing, absorption, adhesion thresholds or subsequent bounces. There is no matched measurement, uncertainty estimate or independent physical error bound for these two responses.

### Waves within the uncoated film

[The wave model](../../scenes/monsoon/film-waves.ts) uses the [finite-depth gravity-capillary dispersion relation, equation 11.139 in The Physics of Waves](https://ocw.mit.edu/courses/8-03sc-physics-iii-vibrations-and-waves-fall-2016/ef731c1b91d77a6db003f6c27e300d25_MIT8_03SCF16_Textbook.pdf#page=304). For wavenumber k and mean depth h, ω² = (gk + σk³/ρ) tanh(kh). Use the supplied volume divided by the widest nominal area for h. This gives different propagation rates to short ripples and long waves.

The grain shifts the height and position of the raised rim. The divergence of an inward flow supplies the initial rate of change of depth. Its speed scale is the lesser of 0.35U and 1.4√(σ/ρh). Project these two fields onto a 32 × 32 cosine basis over a square of side 2.5 times the peak radius L. At 0.48T start advancing each mode with its own sine and cosine terms. Apply an empirical exponential decay rate of 3√(σ/ρL³) + (0.000014 m²/s)k². Exclude the constant mode and reconstruct at each requested time, so seeking needs no warm-up or stored frame sequence.

The square has reflecting boundaries outside the nominal footprint. The solver assumes small waves and uniform mean depth even during large deformation. Reflections from the square, the transfer onto a moving outline and the minimum local depth multiplier of 0.08 can affect late waves. After interpolation the mesh still needs a volume correction. This approximation cannot describe overturning or detached spray.

## Reproduce

Use seed 1, daylight and Reset. The 8 mm sphere starts from rest 110.3625 mm above the surface without drag. Contact is at 150 ms and 1.4715 m/s. Compare **Surface-level** with **Macro** on mute, at 1× and 1/16×. Step at 0.05 ms across contact and use **Peak spread**. Use **Tracking** to keep the coated drop visible through its apex.

| Time from touch | Uncoated contact diameter | Upper surface | Coated gap |
| --- | --- | --- | --- |
| 0 ms | 0 mm | 8.000 mm | 0 mm |
| +0.05 ms | 1.533 mm | 7.927 mm | 0 mm |
| +1 ms | 6.736 mm | 6.777 mm | 0 mm |
| +13.761 ms | 20.516 mm | 1.814 mm | 0 mm |
| +38 ms | 19.593 mm | 2.452 mm | 0 mm |
| +87 ms | 19.593 mm | 1.273 mm | 11.297 mm |

**Quantitative check.** These are inspector samples at 0.001 mm display resolution. The upper surface is the highest point, which can be on the rim. For the grain-dependent outline, integrate the signed triangle projections, rescale the heights to conserve volume, then measure the corrected triangles again to obtain the equal-area diameter and retained water. The inspector reports 268.083 µL at contact, peak and recoil, matching the release within 0.001 µL. The coating lifts at +38.107 ms and returns at +134.107 ms.

**Functional check.** The browser tests compare the shadow before contact with the first wet frame, measure the upper silhouette during recoil, step backward, and save and restore the coated drop in flight. Reset selects uncoated stone. The original first-frame darkening test runs on its explicit preview.

**Visual check.** Muted Surface-level and Macro replays at 1× and 1/16× gave matching upper heights at +16, +32 and +48 ms (1.810, 2.057 and 2.117 mm). The early rim breaks into uneven peaks around +9 ms. The centre lifts briefly around +38 ms while the rest of the sheet stays low. The shader uses local normals, a single refraction onto flat stone and a daylight contrast adjustment. At 1× a display can skip the entire outward phase. Creator approval remains open.

## Leading sheet review (#39)

On uncoated stone the [earlier profile at e25a3cc](https://github.com/VedankNaik/vismaya/issues/39) raised almost the full perimeter together. The new profile keeps the incoming cap through half the time it would take its equator to reach the stone at constant impact speed (b/U). Over the next 0.9 b/U it blends into a narrowing central body feeding a tapered layer. A rounded ridge grows near 86% of the moving radius. From 0.40T to 0.68T the body flattens into the existing wave field. The first contact, nominal spread, grain outline, late waves and coated bounce retain their earlier models.

**Measurements and limits.** Reset, open Inspector, change only Diameter and apply. Use daylight, seed 1, uncoated stone, 110.3625 mm from rest, no drag or stretch. Contact is at 150 ms for all three releases. Seek to the offsets below, rounded to the nearest microsecond. The four rows per size are touch, 22%, 44% and Peak spread.

| Drop (mm) | Offset (ms) | Contact diameter (mm) | Upper height (mm) | On stone (µL) |
| --- | --- | --- | --- | --- |
| 2 | 0 | 0.000 | 2.000 | 4.189 |
| 2 | 0.597 | 2.516 | 1.329 | 4.189 |
| 2 | 1.194 | 3.481 | 1.033 | 4.189 |
| 2 | 2.714 | 4.343 | 0.515 | 4.189 |
| 4.7 | 0 | 0.000 | 4.700 | 54.362 |
| 4.7 | 1.779 | 6.682 | 2.914 | 54.362 |
| 4.7 | 3.557 | 9.488 | 2.098 | 54.362 |
| 4.7 | 8.085 | 12.053 | 1.045 | 54.362 |
| 8 | 0 | 0.000 | 8.000 | 268.083 |
| 8 | 3.027 | 11.372 | 4.960 | 268.083 |
| 8 | 6.055 | 16.150 | 3.570 | 268.083 |
| 8 | 13.761 | 20.516 | 1.814 | 268.083 |

The inspector agrees with πD³/6 within 0.001 µL at every checkpoint, below 0.024% even at 2 mm. The mesh correction enforces total volume. The division of water between body, layer and ridge is prescribed visually. No matched measurements or physical uncertainties are available. Stone remains **Experimental**.

**Functional.** Playwright checks the side silhouette against the dry view at 44%, the descent of the 2 mm body as its footprint widens, first contact, recoil and the separate coated flight. All three sizes replayed to +100 ms with matching diameter, height and volume at both speeds and angles.

**Visual.** Compared local daylight stills and sampled muted Chrome WebGPU replays in Surface-level and Macro at 1× and 1/16×. At 22% the outer slope starts to flare. At 44% a low lip is visible beyond the central slope, clearest on the larger drops. In Macro a bright curved line follows the join. The peak has uneven crests. The centre still looks dark and the glossy rim stands out against the grain. Normal speed can skip the spread entirely, especially for 2 mm. Creator approval remains open on [#21](https://github.com/VedankNaik/vismaya/issues/21).

**Performance.** On Intel Iris Xe, 1280 × 720, Full, Surface-level, 8 mm, daylight, start at contact at 1/100× and time the first 1.5 seconds without capture. Two runs on Chrome 159 WebGPU averaged 16.7 and 16.7 ms (90 intervals each). Chromium 160 WebGL 2 averaged 221.4 and 189.6 ms (7 and 8 intervals), missing the 33.3 ms target. These short samples include browser scheduling. The film uses the same mesh and render passes.

## Frame intervals with dispersing waves

Using the same 720p protocol below on Intel Iris Xe, Chrome 159 WebGPU averaged 16.7 ms for Original preview, uncoated stone and coating (180, 180 and 181 intervals). Chromium 160 WebGL 2 averaged 147.7, 164.9 and 158.3 ms (22, 19 and 20 intervals). The fallback remains below 30 fps. The uncoated case retains the initial spectrum and working arrays per active release. Each sample evaluates 1,024 modes, performs two 32 × 32 matrix passes and interpolates the field on the existing mesh. No extra render pass or quality change.

## Frame intervals after the recoil revision

The 28 December 2026 run used the protocol below. Chrome 159 WebGPU averaged 16.7 ms on Original preview, uncoated stone and coating (181 intervals each). Chromium 160 WebGL 2 averaged 93.9, 131.9 and 146.2 ms (33, 24 and 22 intervals). The fallback still misses the 33.3 ms target. Compare samples within each run because browser scheduling varied between sessions. Uncoated stone reuses a grain outline per release and peak radius. The CPU integrates the triangles twice per sample during pinning. The render pass count and mesh resolution are unchanged.

### Previous preview at 9b6cc88

On 24 December 2026, compare the original and new responses in the same build on Windows, Intel Iris Xe, headless at 1280 × 720. Use Surface-level, Full detail, daylight, seed 1 and the same 8 mm fall. Start at Contact at 1/100× and sample consecutive animation frame timestamps from +4 to +34 ms. Values are mean intervals in milliseconds, with sample counts in parentheses.

| Browser and backend | Original preview | Uncoated stone | Coating |
| --- | --- | --- | --- |
| Chrome 159 WebGPU | 16.7 (180) | 16.7 (181) | 16.7 (181) |
| Chromium 160 WebGL 2 | 204.2 (16) | 277.8 (12) | 228.6 (14) |

Only WebGPU met the 33.3 ms target in this sample. The fallback's short sample includes a 483 ms interval on uncoated stone. These observations include browser scheduling and cannot isolate GPU time. There is one active drop, one 96 × 64 film updated in place and at most one hop. There is no quality reduction, extra render pass or simulation history to replay on a seek.
