# Experiment E · Shallow standing water

[Issue #17](https://github.com/VedankNaik/vismaya/issues/17). In the local studio select Puddle, open Inspector, choose the 4.7 mm drip and enable Model refill at 3 mm. Repeat at 1.5 mm. Each choice starts a fresh run. Original preview retains the earlier flat comparison. Switch to Stone to repeat the same approach.

## Physical comparison

Seed 1, 110.3625 mm gap, 5% elongation, still air, sphere drag, water at rest at room temperature. Contact at 150.414 ms and 1.4617 m/s. These are studio readings at 1 µs and 0.0001 m/s resolution. Crest speed refers to the 12 mm component after the rim stops expanding. Refill is the first return of the centre to rest level.

| Depth | Cavity at +8 ms | Rim at +8 ms | Cavity at +20 ms | Refill | Rebound at +38 ms | Crest speed |
| --- | --- | --- | --- | --- | --- | --- |
| 3 mm | 3.000 mm | 1.020 mm | 2.050 mm | 29.628 ms | 0.289 mm | 0.229 m/s |
| 1.5 mm | 1.500 mm | 0.510 mm | 1.500 mm | 39.229 ms | 0 mm | 0.193 m/s |

[Van Hinsberg et al., Figs. 6–8](https://ilasseurope.org/ICLASS/ILASS2007/Full%20text/Texts/ILASSPaperVanHinsberg.pdf#page=4) measured bed contact and a longer wait before retraction in shallower pools with 2.97 mm drops. Their 1.7 m/s comparison has h/D near 0.5 and 1. Our ratios are 0.32 and 0.64. Only the bed limit and ordering transfer. The maximum depths coincide with the imposed bed depths by construction. Independent timing, height and wave speed errors and uncertainties are unknown.

**Approximated** for this comparison. Scale the radial extent with diameter times We^¼. Bound penetration by depth. Allow 1.5 penetration transit times to reach bottom. Delay lift by a fraction of the oscillation period increasing with D/h. Relax the centre and rim on separate clocks, then give the centre a single low capillary rebound. At neither depth do we model a tall jet, crown or breakup. [Rajendran et al., Fig. 5](https://arxiv.org/pdf/2310.02526#page=22) used films near h/D = 0.1. Their ejecta cannot establish a threshold for this basin. Treat other releases as **Experimental**.

Use the [finite-depth dispersion relation](single-drop.md#shallow-water) for 8, 12 and 18 mm packets with exponentially decaying amplitude. The mesh supplies the reflected normal. A smooth taper absorbs motion before the sloping shore. There are no reflected waves. The basin receives all 54.362 µL at contact (under 0.01% rounding difference from πD³/6). The merging cap depicts part of this transfer. The fixed mean level represents an external reservoir. The local height profile is a shape approximation and its integral is not a volume measurement.

## Browser review

**Functional.** [Playwright](../../tests/basin.spec.ts) checks depth limits, rebound, the lip above the calm plane, reflection moving out and clearing, dry stone, pause, orbit, replay and reset. Compare both 1× and 1/16× at 170 ms.

**Visual.** At 1280 × 720 compare Surface-level, Macro and Top-down on mute at −1, 0, +1, +3, +8, +20, +28, +38, +50 and +100 ms. The near lip hides the bottom in profile. Overhead, the bright inner edge surrounds a dark centre. The late wave is faint against open sky. Macro shows the canopy bending at different radii and clearing behind the wave. The shape remains circular away from shore. Small bright edge pixels vary around the lip. Creator review remains open.

The browser checks travel between +8 and +28 ms using the displayed radius of the 12 mm component, before it reaches the bank. This is an internal check. Wave amplitude samples the largest absolute elevation beyond 1.35 rim radii along the open side. It falls by more than half between +38 and +250 ms at 3 mm.

**Performance.** At `fe57a90` on Windows, Iris Xe, headless Chrome 159 WebGPU, 1280 × 720, Macro at 3 mm, begin 10 ms before contact. Muted playback at 1× skipped most of the impact. At 1/16× the inspector reported 24.6 ms at +21 ms. At 1/100× with screenshots during playback, it reported 38.1–44.4 ms between +12 and +44 ms, above the 33.3 ms target. These individual samples include scheduling and capture load. One radial profile sampled at 256 radii, 160 sectors, three wavelengths and no accumulated history. No asynchronous work or automatic quality change. See the [development laptop review](https://github.com/VedankNaik/vismaya/issues/20) for the fallback comparison.
