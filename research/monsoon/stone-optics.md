# Transmission during the stone impact

[Issue #41](https://github.com/VedankNaik/vismaya/issues/41) compares the uncoated [stone response](stone.md) at `ab7804b` with the preceding sheet at `6b8beba`. For this comparison use seed 1, Full detail, a 110.3625 mm fall from rest, drag off and zero stretch. Apply 2, 4.7 and 8 mm in turn. Use **Surface-level** and **Macro**. Compare daylight and Laboratory at contact, +1, +3, +6, +9 and +38 ms. Replay in daylight on mute at 1× and 1/16×.

## Rendering

The old lens faded across the whole drop according to elapsed spread. Now its weight falls as the cap loses height. The thin outer sheet hands over to the refracted stone before the thicker centre. Once the sheet has formed, the waves keep their own slopes for both reflection and refraction. Trace the refracted direction to the stone using the local depth. Preserve more mineral contrast for short paths when looking down. Give the reflected sky more weight at grazing angles. Taper the mirror and glint as the water thins at the edge.

The lens is an ellipsoid fitted to the changing width and height. The renderer blends two light estimates without tracing a second intersection on the actual deformed mesh. The 74% height-loss scale, 5 mm path range for lifting the grain, edge fade and sky gains are visual choices. There is no measured optical calibration.

## Functional checks

The [browser checks](../../tests/stone-optics.spec.ts) compare the area of blue sky seen through the 8 mm body at +3 ms with contact and local grain contrast at +9 ms with dry stone. They use broad differences within a browser session. Both passed in Chrome, alongside the contact, grazing reflection and coating replay checks. Neither check can establish that motion looks natural. All six daylight replays reached +100 ms with matching final measurements at both speeds.

## Physical limits

The stone prediction stays **Experimental**. The shader changes no trajectory, contact surface, footprint, volume or coated response. Inspector readings at all six offsets agreed across lighting and views within each browser. Across browsers the largest differences were 0.001 mm in contact diameter and 0.008 mm in cap height (8 mm drop at +9 ms). The grain-dependent outline can vary with browser rendering. Contact was at 150.000 ms and 1.4715 m/s. For 8 mm, the +3 ms diameter and height remained 11.322 and 4.977 mm respectively. The film retained 4.189, 54.362 and 268.083 µL respectively for the three sizes, matching the supplied sphere volumes within the 0.001 µL display resolution. These are consistency checks. There are no matched physical measurements or uncertainty estimates for this stone.

## Visual observations

The local comparisons cover 72 stills per backend and sampled frames from the muted Chrome replays. In daylight the 8 mm Macro view retains the inverted canopy at +1 ms and a band of sky at +3 ms above visible grain. At +6 ms a long glint tracks the slope. At +9 and +38 ms the refracted stone is clearer around the raised edge. The 4.7 mm and 2 mm drops flatten sooner. Orbiting the paused 8 mm drop changed the glint and displaced grain without advancing time.

In Laboratory the strip reflection still makes a pronounced curved band, particularly at +3 ms. The muted grain there makes the film harder to read. At 1× the recording can skip the first few milliseconds. Even 1/16× undersamples the small drop. Use the matched stills to inspect those moments. Creator review remains open on [#21](https://github.com/VedankNaik/vismaya/issues/21).

## Performance

Intel Iris Xe on Windows, headless, 1280 × 720. Use the 8 mm daylight Surface-level view at 1/100× for 1.5 seconds from contact, without capture. Two runs per backend. Browser animation-frame intervals include scheduling and rendering.

| Browser and backend | Mean interval (ms) | 95th percentile (ms) | Intervals |
| --- | --- | --- | --- |
| Chrome 159 WebGPU | 16.7, 16.7 | 16.9, 16.8 | 90, 90 |
| Chromium 160 WebGL 2 | 185.2, 181.5 | 200.1, 200.0 | 9, 9 |

Only WebGPU met the provisional 33.3 ms target. The short fallback samples cover about 16 ms of scene time. The shader uses the existing film mesh and render pass at the same detail.
