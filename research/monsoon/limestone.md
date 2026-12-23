# Experiment D · Water on Savonnières limestone

[Issue #16](https://github.com/VedankNaik/vismaya/issues/16) · 22 December 2026 · Scene `87f5089` · Inspector and shared spread calculation `fd8bb5d` · [Studio walkthrough](../../apps/studio/README.md#watch-water-soak-into-limestone)

## Physical comparison

Use the 2 mm limestone reference, seed 1, still air, fresh water at room temperature (998 kg/m³, 0.0728 N/m, 1 mPa·s), sphere drag, 5% elongation and zero release speed. The 52.2115 mm gap was chosen to give 1.0000 m/s at contact, 103.774 ms into the fall. This matches an input. It supplies no independent flight validation.

[Lee, Figs. 10.2–10.3](https://www.research-collection.ethz.ch/server/api/core/bitstreams/d63df231-e7c7-4bf7-b0b6-406130571549/content#page=140) show a contact diameter near 3.8 mm that holds while the profile changes. [Fig. 11.1b](https://www.research-collection.ethz.ch/server/api/core/bitstreams/d63df231-e7c7-4bf7-b0b6-406130571549/content#page=158) shows maximum spread at 2.8 ms, inward motion by 10 ms and a rounded cap at 100 ms. Allow roughly 0.1 mm for reading the trace and 0.5 ms for identifying the start of the plateau. The studio's 3.800 mm at 2.800 ms matches both fit inputs to reading precision (0% nominal difference). **Calibrated** for the reference peak and pinning. The model reports the circular diameter of the same contact area. A side image measures one span of an irregular outline.

[Lee et al., 2016, §§2.1–2.4](https://www.kns.org/files/pre_paper/35/16S-183%EC%9D%B4%EC%9E%AC%EB%B4%89.pdf) report 27% porosity and 100 µm effective pore radius. These identify the proxy. The model uses an effective uptake rate fitted to the stone as a whole. Fig. 2's 4.3 mg neutron sequence at 0.5 m/s supports the presence of a reservoir at 3 s under different conditions. For timing use the red 1 m/s data in [Lee, Fig. 10.7a](https://www.research-collection.ethz.ch/server/api/core/bitstreams/d63df231-e7c7-4bf7-b0b6-406130571549/content#page=147). Most uptake follows the first 100 ms. The moving profile limits early volume estimates.

| From contact | Contact diameter | Maximum height | On stone | Absorbed |
| ---: | ---: | ---: | ---: | ---: |
| 0 ms | 0 mm | 1.956 mm | 4.19 µL | 0 µL |
| 0.05 ms | 0.715 mm | 1.916 mm | 4.19 µL | 0 µL |
| 2.8 ms | 3.800 mm | 0.452 mm | 4.19 µL | 0 µL |
| 10 ms | 3.800 mm | 0.790 mm | 4.19 µL | <0.005 µL |
| 100 ms | 3.800 mm | 0.730 mm | 4.14 µL | 0.05 µL |
| 1 s | 3.800 mm | 0.647 mm | 3.67 µL | 0.52 µL |
| 3 s | 3.800 mm | 0.462 mm | 2.62 µL | 1.57 µL |
| 8 s | 0 mm | 0 mm | 0 µL | 4.19 µL |

The normalized absorbed fraction at 1 s is about 0.125 versus roughly 0.14 on the plot (11% relative difference). At 3 s it is 0.375 versus roughly 0.40 (6%). Allow about ±0.05 in fraction and ±1 s around depletion for visual interpolation on the log time axis. These are reading allowances. Independent repeat uncertainty is unavailable. The measurements above are rounded. No water is ejected. The rounded total differs from the 4.189 µL supply by less than 1% throughout the table.

## Model and limits

- The contact diameter grows as the peak times √(p(2−p)), where p is the fraction of time to maximum spread. The incoming profile flattens over one vertical radius transit. The raised rim moves inward over one free-drop oscillation period, then the centre settles over another. The edge stays pinned. **Approximated** height, recoil and early spread.
- The 96 edge samples read the seeded grain around the peak circle. Smooth adjacent rays, normalize the polygon area and taper the distortion towards the centre. Integrate signed projected triangle areas times mean elevation and scale the heights to the remaining volume. No historical frames are required.
- **Approximated** uptake starts after peak spread. Constant average volume flux per pinned area exhausts the reference cap at 8 s. The dark mark outlasts the cap. Its contrast and extent are visual estimates. The simulation stops at depletion and omits subsurface redistribution and evaporation.
- **Experimental** for other drops. Scale the peak spread ratio with the fourth root of the Weber number relative to the reference, with a floor of 1.25. Scale time to peak with diameter divided by speed and depletion time with volume divided by peak area. This deposition model excludes breakup. For pendant drops, add source residue to the water on and inside the stone. Delivered volume already includes both portions.
- Weathered laterite has no measured inputs here. The original preview remains a visual comparison. Any laterite estimate would be **Experimental** until separately measured and calibrated.

## Browser review

**Functional.** [Playwright](../../tests/limestone.spec.ts) steps across contact at 0.05 ms, checks the pinned footprint and surface balance, measures the side silhouette and overhead outline, and checks a tile feed. At 1× and 1/16×, replay reaches +10.226 ms with matching readings after a 30 s pause. The puddle stays calm. Reset clears the wet mark. The inspector transfers the water at the same scene time as flight ends, with zero observed clock offset.

**Review correction.** At `87f5089` a 1 mm drop at 51% uptake showed 0.27 + 0.26 µL. That exceeded its 0.5236 µL supply by 1.22% due to rounding. At `fd8bb5d` the stone measurements show three decimals and distinguish a trace below 0.001 µL from zero. Playwright checks both the 1% reporting budget and the last 0.05 ms before depletion. The reference label now limits calibration to peak and pinning.

**Visual.** In local Lab side captures at 1280 × 720, the thin rim at +2.8 ms gives way to a higher centre at +10 ms. At +3 s the cap remains attached. Daylight overhead stills show grain through the cap and an irregular dark mark at depletion. Tapering the edge displacement reduced radial streaks through the centre. Bright highlights can still split near the edge. The wet colour and reflection are approximations. Creator review of muted motion remains open.

**Performance.** Windows, Intel Iris Xe, headless, inspector open, Lab, Surface-level, 1280 × 720 at 1/100× from contact. Apply the same 2 mm release described above to the original Stone preview and the limestone sample. Both reach contact at 103.774 ms. Read the frame interval after about 4.2 s of wall time (+42 to +46 ms in the scene).

| Browser | Original Stone, `8b99b89` | Limestone, `fd8bb5d` |
| --- | ---: | ---: |
| Chrome 159 WebGPU | 16.7 ms | 16.7 ms |
| Chromium 160 WebGL 2 | 103.3 ms | 176.7 ms |

These short samples include browser scheduling. An earlier limestone run at `87f5089` gave 17.3 and 113.3 ms respectively. The original bead is already gone by +25 ms. The limestone camera magnifies the retained cap, so the comparison includes differences in framing and shading. The fallback misses the 33.3 ms target. Use stepping to inspect onset. Both limestone backends use the same 64 intervals, 96 sectors and 128 × 128 local grain patch. No quality changes, background jobs or secondary particles.
