# Glass breakup comparison

[Issue #18](https://github.com/VedankNaik/vismaya/issues/18). Choose Glass → Inspector → 2.05 m/s comparison. In Lab, jump to Contact and use 0.05 ms steps around separation. Switch Glass finish at the same time. Reset returns to the original drop and restores smooth OTS and full detail.

## Physical evidence

[Quetzeri-Santiago et al., Fig. 1 and Movies 1–2](https://www.nature.com/articles/s41598-019-51490-5#Fig1) show water on smooth and 120-grit glass at the same 2.05 m/s. Only the rough Glaco sample ejects beads. The studio uses the 2.4 mm drop from rest across 227.8866 mm with drag and 5% stretch, giving 2.0500 m/s at 218.205 ms. The release gap fits that impact speed. **Calibrated** binary outcome for these two coated surfaces at this point. No independent validation of the threshold or trajectories.

**Experimental** elsewhere. On Glaco, We ≥ 60 selects a raised attached rim. On 120-grit Glaco only, for 2–3 mm drops at We ≥ 120, model ejection. Lower energy and other treatments default to deposition. The non-ejecting states can still show a raised edge during spreading. The OTS width law supplies a proxy for coated recoil. Roughness changes the breakup decision, with no microscopic surface rendering. No inference about splash on limestone or in standing water. These glass landings cannot generate puddle ripples.

Pinch off 3–8 beads between 0.78 and 0.99 times the spread time. Draw their water from the film over the preceding 0.12 spread times. The representing spheres grow into the attached rim. Ignore overlap in the optical transition. After separation use gravity and constant horizontal velocity with staggered azimuth, size and launch speed. Launch each lower pole from its own rim peak on the volume-corrected film. Solve the positive root of height + vertical speed × time − g × time² / 2 = 0 for the slide crossing. Grain direction rotates the irregular spray by 45° for an asymmetric comparison. The azimuths are estimates. Flatten its lower hemisphere into the glass over 1 ms, widening the visible base to preserve volume. All water stays resolved at the count limit. There is no satellite cascade, drag on these short arcs or secondary absorption.

| Time since contact | Flying | Landed | In flight | On glass including landed |
| --- | ---: | ---: | ---: | ---: |
| 2 ms | 0 | 0 | 0 µL | 7.23 µL |
| 2.5 ms | 3 | 0 | 0.080 µL | 7.15 µL |
| 3–12 ms | 7 | 0 | 0.201 µL | 7.03 µL |
| 25 ms | 7 | 0 | 0.201 µL | 7.03 µL |
| 45 ms | 0 | 7 | 0 µL | 7.23 µL |

At most 0.12% short of 7.238 µL at these samples including mesh and display rounding. Returned is a subset of On glass. Airborne volume tracks only the incoming drop. Timing and height errors against measured breakup are unknown. Count, sizes, asymmetry and separation times are estimates.

## Local review

Performance baseline `e38e9c2`, seed 1, still air. The height limit is now 230 mm to accommodate the matched approach. At that limit a 1 mm drop from rest with drag reaches contact at 226.341 ms within the 250 ms budget.

**Review correction.** The first launch placed the beads inside the rim. The corrected launch puts the lowest bead bottom at 0.420 mm at +3 ms, just above the raised sheet. The table and stills reflect the correction. Resetting during flight and repeating the comparison restores the same overhead pattern.

**Functional.** [Playwright](../../tests/splash.spec.ts) compares the treatments and rendered beads, checks balance and repeatability with both detail settings, seeks before contact and resets.

**Visual.** Muted 1280 × 720 Lab stills in Surface-level and Top-down at +2, +2.5, +3, +12, +25 and +45 ms show the small protrusions near the lip, then separated beads above the slide. The smooth sample shows only the returning cap. Some trajectories overlap in profile. The outer landing sites leave the close crop. Use a wider orbit for the full distribution. The drops are round and lack stretched ligaments. Creator approval is open.

**Performance.** Change the diameter to 3 mm and apply. At 1/100× from contact in Lab Surface-level on Iris Xe, Windows, muted headless Chrome 159 WebGPU, 1280 × 720, the inspector reported 17.2–18.0 ms at full detail (32 × 20 per bead) and 17.1–17.9 ms at reduced detail (12 × 8). Samples near +12, +27 and +46 ms gave eight, six and zero flying beads respectively in both runs. At +12 ms both carried 0.473 µL. Eight meshes are reused with no history or queued jobs.
