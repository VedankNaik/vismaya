# Local recoil on uncoated stone

[Issue #40](https://github.com/VedankNaik/vismaya/issues/40) follows the [leading sheet](stone.md#leading-sheet-review-39). At `6b8beba` all sections receded by the same fraction. For the default 8 mm release, four radii lost 0.120–0.130 mm between peak and +22 ms and barely changed after +38 ms. The side view showed one smooth central rise.

## Reproduce

Use Reset, seed 1, daylight and uncoated stone. Release from rest over 110.3625 mm with drag off and zero stretch. Change only Diameter, apply, then jump to contact (150 ms). Use Peak spread and seek to +22, +38, +55 and +100 ms. Compare Surface-level and Macro on mute at 1× and 1/16×. Inspector reports the equal-area diameter, highest point, water on stone and contact radii along four fixed world axes. The radii measure the water touching the stone, independent of camera and wet stain.

## Physical model and limits

Use the existing smooth grain samples around the nominal peak circle. Each of the 96 directions has a hold factor H between 0 and 1. Short runs against the grain pin earlier and release later. Once the skirt is fed at 68% of the spread interval T, advance the local spread clock by up to 0.18 HT. At the local maximum radial velocity reaches zero. Leave the largest spread and the incoming ellipsoid unchanged.

Starting at T, hold for 0.84 Hτ, then retreat by (12 − 5H)% of the local radius over (0.8 + 0.32 H)τ, where τ is 0.37 of the incoming mode period. The displaced water raises a lip behind each moving edge as its radial speed increases. Share the lift with three neighbours on either side. Reduce reflected wave amplitudes after T + τ. Recompute from scene time and integrate the corrected triangles as in the [film model](stone.md#waves-within-the-uncoated-film).

Stone remains **Experimental**. The hold, distance, timing and lift are visual estimates. The model conserves overall volume but does not solve local momentum or fluxes, dynamic contact angles, fracture, uptake or splash. No matched measurement, uncertainty or physical error bound is available. The coated sample retains the separate single hop.

## Measurements

Local captures used the changes committed as `ee923d1` on top of the saved experiment revision `6b8beba`. At 8 mm, the −Z edge held through +22 ms while the −X edge retreated 0.499 mm. Between +38 and +55 ms the −Z edge moved inward by another 0.613 mm while −X held. The highest point rose 0.613 mm between +22 and +38 ms, then fell 0.666 mm by +55 ms.

| 8 mm drop, time from contact | Diameter (mm) | Height (mm) | −X (mm) | +Z (mm) | +X (mm) | −Z (mm) |
| --- | --- | --- | --- | --- | --- | --- |
| Peak +13.761 ms | 20.516 | 1.814 | 10.828 | 10.690 | 10.394 | 10.024 |
| +22 ms | 20.315 | 1.581 | 10.329 | 10.310 | 10.381 | 10.024 |
| +38 ms | 19.207 | 2.194 | 9.529 | 9.433 | 9.440 | 9.829 |
| +55 ms | 18.587 | 1.528 | 9.529 | 9.433 | 9.319 | 9.216 |
| +100 ms | 18.553 | 1.287 | 9.529 | 9.433 | 9.319 | 9.215 |

The 2 mm drop peaked at +2.714 ms with 4.343 mm contact diameter and 0.515 mm height. By +22 ms it had settled to 3.930 and 0.448 mm. The 4.7 mm drop peaked at +8.085 ms with 12.053 mm diameter and 1.045 mm height. It rose to 1.152 mm at +22 ms and settled to 10.904 mm diameter and 0.756 mm height. At every checkpoint the three releases retained 4.189, 54.362 and 268.083 µL respectively. The difference from πD³/6 was below 0.001 µL, less than 0.024% of the supplied volume. Display resolution was 0.001 mm and 0.001 µL.

## Browser checks

Playwright checked staggered stops, retreat after a hold, the raised shoulders, recoil phase, water balance, seeking and the coated hop. The daylight reflection check follows the raised shoulders 15 pixels higher and compares them with the same dry strips. All twelve muted replays reached +100 ms with the same diameter, height and retained water for each size at both speeds and views.

## Visual review

In the matched Chrome WebGPU stills and sampled muted replays, the 8 mm rim pulls back in uneven sections. At +38 ms the centre is still rounded in Surface-level, with lower crests along both sides. In Macro the left lip catches a bright reflection while the back edge is still raised. The film remains dark. At +55 ms the ridge has largely subsided. The smaller drops settle sooner. At 1× the recording can miss most of the spread, especially at 2 mm. Use 1/16× and the peak still to see the uneven lip. Creator approval remains open on [#21](https://github.com/VedankNaik/vismaya/issues/21).

## Frame times

On Intel Iris Xe, headless Chrome 159 WebGPU, 1280 × 720 Full, run the default 8 mm drop in Surface-level from contact at 1/100×. Two isolated 1.5 s runs without capture averaged 16.7 ms each over 91 and 90 animation-frame intervals. The 95th percentiles were 16.8 and 16.9 ms respectively. This samples the first 15 ms of spread and includes browser scheduling. The rim uses the existing mesh with bounded work per sector and no additional render pass.
