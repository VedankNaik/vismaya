# Settling on uncoated stone

[Issue #42](https://github.com/VedankNaik/vismaya/issues/42) follows the [local recoil](stone-rim.md) and [transmission](stone-optics.md) changes. At `f6b8ac4` the wet patch remained almost entirely hidden under the glossy film. The following review covers `600c133`.

## Reproduce

Launch the [studio](../../apps/studio/README.md), press Reset and use uncoated stone in daylight, seed 1, Full detail. Release from rest over 110.3625 mm with drag off and zero stretch. Apply diameters 2, 4.7 and 8 mm. Contact occurs at 150.000 ms with speed 1.4715 m/s. Use Surface-level and Macro, replay muted at 1× and 1/16× and compare Peak spread with scene times 188, 237 and 250 ms. The +100 ms hold is also End. Drag in Orbit while paused and check the trace against the mineral pattern. Reset and return to the same camera for the dry view. Keep captures local.

## Water balance and physical limits

Assume zero uptake for this short uncoated run. The grain traps some water on the surface as the film recedes. Assign an **Experimental** equivalent depth of 10 µm over the exposed area between the peak and current 96-sided contact polygons. Subtract that volume before correcting the mobile mesh, then add it to the measured mesh volume for **On stone**. **Contact diameter** and the four radii describe the continuous mobile film. Absorbed and ejected water stay at zero. [Savonnières limestone](limestone.md) retains its separate uptake model.

Once even the slowest sector has returned, blend the profile over 1.4 recoil intervals towards `(1 − r^5.25)^1.4`, with r running from the centre to each local edge. The shoulder meets the stone at zero slope. More water stays near the centre than in the old flat profile. Transfer to the trace slightly reduces the earlier peak of the returning crest at +38 ms for 8 mm, from 2.194 to 2.190 mm. The contact line still follows the same grain and timing. The edge of the darkening uses a softened projection of the peak polygon, with grain-dependent contrast. Fade highlights where the settled layer is thin.

| Drop (mm) | From contact (ms) | Contact diameter (mm) | Height (mm) | Mobile film (µL) | Wet trace (µL) |
| --- | --- | --- | --- | --- | --- |
| 2 | 2.714 peak | 4.343 | 0.515 | 4.189 | 0.000 |
| 2 | 38, 87, 100 | 3.930 | 0.485 | 4.162 | 0.027 |
| 4.7 | 8.085 peak | 12.053 | 1.045 | 54.362 | 0.000 |
| 4.7 | 38 | 10.904 | 0.792 | 54.154 | 0.207 |
| 4.7 | 87, 100 | 10.904 | 0.820 | 54.154 | 0.207 |
| 8 | 13.761 peak | 20.516 | 1.814 | 268.083 | 0.000 |
| 8 | 38 | 19.207 | 2.190 | 267.674 | 0.408 |
| 8 | 87 | 18.553 | 1.380 | 267.480 | 0.602 |
| 8 | 100 | 18.553 | 1.399 | 267.480 | 0.602 |

Inspector reported 4.189, 54.362 and 268.083 µL on stone throughout these holds. Each total and the sum of the two separately rounded values agreed with πD³/6 within 0.001 µL, below 0.024% of supplied volume. This checks conservation only. No matched physical measurements or uncertainty bounds are available. The assumed trace depth, final profile, timing and wet optics are visual estimates. This model omits pore transport, local flow between sectors, evaporation and spray.

## Functional checks

[Browser checks](../../tests/stone-settling.spec.ts) cover the split after a seek, the damp strip beyond the mobile film, dry ground farther out, Reset and the side silhouette. The [contrast check](../../tests/stone-optics.spec.ts) also samples the held film. Both views and all paused orbits agreed on time, height, contact diameter and water readings. All twelve replays reproduced the corresponding held measurements. Reset cleared the retained water.

## Visual findings

In the matched stills the 8 mm rim shows separate crests at peak and the centre rises at +38 ms. By +87 and +100 ms the shoulders slope into an uneven dark band. The crack at the right of Macro meets the same part of the band as the camera turns. The highlight moves and grain remains visible through the centre. A broad reflection still spans the raised centre at grazing angles. The 2 mm drop retains a distinct bright point.

In sampled muted playback the uneven retreat reads best at 1/16× for 8 mm. The smaller drops settle sooner. At 1× recording can miss the moving edge entirely. Use the stills for those short transitions. Creator approval remains open on [#21](https://github.com/VedankNaik/vismaya/issues/21).

## Frame times

On Intel Iris Xe, headless Chrome 159 WebGPU, 1280 × 720, Full detail, run the 8 mm case from +38 ms to End at 1/16× without capture. Two runs per view each recorded 60 animation-frame intervals averaging 16.7 ms. The 95th percentiles were 16.9 and 16.8 ms for Surface-level and 16.8 and 16.9 ms for Macro. These short samples include scheduling. The mask uses one 512 × 512 texture updated when the peak radius changes. Mesh resolution and render passes stay fixed. WebGL 2 timing was outside this check.
