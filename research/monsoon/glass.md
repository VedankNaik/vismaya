# Experiment C · Water on smooth glass

[Issue #15](https://github.com/VedankNaik/vismaya/issues/15) · 22 December 2026 · Scene `eb1b10e` · [Studio walkthrough](../../apps/studio/README.md#measure-spread-and-recoil-on-glass)

## Physical comparison

[Gorin et al., Methods and Fig. 4b](https://arxiv.org/pdf/2202.03109#page=7) report pure water on smooth microscope glass treated with octadecyltrichlorosilane (OTS), at 23 °C and 40% relative humidity. Use the blue downward triangles, 2.4 ± 0.1 mm at 1.5 m/s. The coating makes the glass water-repellent. Hold roughness fixed across the wetting comparison. No numerical roughness, advancing or receding angle, individual speed uncertainty or incoming aspect ratio is available for that trace.

The studio uses seed 1, still air and room-temperature fresh water (998 kg/m³, 0.0728 N/m, 1 mPa·s). Release at rest with 5% elongation, sphere drag and a 118.927 mm initial gap. The gap was selected to match the impact speed. The measured speed input therefore supplies no independent check on flight. At 156.918 ms the inspector shows 1.5000 m/s, 2.435 mm width and 2.331 mm height. Use contact as time zero below.

| Quantity | Plot estimate | Studio | Absolute relative difference |
| --- | ---: | ---: | ---: |
| Maximum diameter | 6.75 mm | 6.758 mm | 0.12% |
| Time to maximum | 3.3 ms | 3.379 ms | 2.4% |
| Diameter at +10 ms | 3.8 mm | 3.683 mm | 3.1% |
| Diameter at +15 ms | 2.3 mm | 2.423 mm | 5.3% |

**Calibrated** for spread and retraction at this one impact through +15 ms. Read the graph against 5 mm and 5 ms ticks. Allow about ±0.2 mm vertically and ±0.4 ms around the broad peak from line width, point spacing and visual interpolation. These are reading allowances. The authors report camera rates up to 19,000 fps across experiments. The specific frame rate and repeat scatter are unknown. Compare the plotted lateral extent with the outside of the liquid, which coincides with the model footprint at these samples. The figure does not distinguish a small rim overhang from the contact line. The peak difference is within the project's 10% target, but this same trace informed the constants. Independent validation and matched height data remain unavailable.

## Reduced model and limits

- With equivalent diameter D and incoming speed U, use We = ρU²D/σ (74 at reference). Set maximum width M to 0.96 D We^¼ with a floor of 2^⅓ D, the base diameter of an equal-volume hemisphere. Time to maximum T = 0.75 M/U follows the paper's M/U time scale, rounded to a microsecond. For t/T = p from 0 to 1, the footprint grows as M √(p(2−p)).
- On OTS glass, relax towards the hemisphere with a damped oscillation. In units of 0.9 √(ρD³/σ) after T, the remaining fraction of excess width is exp(−1.8x) [cos(πx) + (1.8/π) sin(πx)]. The damping stands in for viscous and contact-line losses at this fluid and treatment. Stop after five such intervals. Late settling and other sizes or speeds are **Experimental**. The **Experimental** hydrophilic option holds M as the rim drains, motivated by the plateau in Fig. 4a. It isolates wetting at the same nominal smooth finish. There is no roughness sweep, microscopic wetting law, absorption, evaporation, rebound or breakup.
- The **Approximated** profile starts at the incident ellipsoid. Grow a skirt from the lower pole during one vertical-radius transit, then concentrate thickness near 91% of the radius before the rim relaxes. The glass plane closes the underside. Scale heights using signed frustum volumes so the total equals the released volume even on the uphill side of the rim. For a feed, residue stays at the source. The model assigns all released water to the deposit at first touch.
- A 96-sided ring encloses sin(2π/96)/(2π/96) of the circular area. **On glass** includes this discretization deficit of 0.071% of the 7.238 µL input, below the 1% target. Rounded readings change from 7.24 µL at contact to 7.23 µL on the faceted film. The mesh estimate excludes float roundoff. This is an internal balance check.

## Browser review

**Functional.** [Playwright](../../tests/glass.spec.ts) steps from −0.05 to +0.05 ms, checks the side silhouette against the bare slide and measures the two axes of the ring from above. At zero gap the full incoming profile is still visible with zero footprint. The next step gives 1.158 mm of contact. The model shares a single contact clock, with zero observed accounting offset and rendered onset bounded by 0.05 ms. Replay at 1× and 1/16× returns to +10.082 ms through a 30 s pause.

**Review corrections.** At `eb1b10e` the prescribed release started behind the top camera. The follow-up raises that camera from 100 to 260 mm and scales zoom proportionally. The browser now checks the visible release, the clearance above the compressed bead and its connection to the slide at +1 ms. The inspector marks the width Experimental beyond +15 ms. These corrections preserve the reported impact measurements.

**Feed check.** At 50 µL/s the dispenser supplied 66.46 µL. At maximum spread the inspector showed 6.66 µL on the source and 59.75 µL on glass (0.08% difference from supply using rounded readings). The tile supplied 45.61 µL with 2.10 µL retained and 43.49 µL on glass (0.04%). Both deposits held these volumes through settling. The film is the delivered water, so adding the two readouts would double-count the drop.

**Visual.** In local Lab stills the near rim hides the central depression at surface level. Top-down shows the annular highlight and continuous centre. The rim spans 0.421 mm vertically at maximum spread. By +10 ms the bead has narrowed and risen to 0.999 mm. In daylight the inverted canopy remains visible across contact and +0.05 ms. The glass uses a tinted reflective backing. The optical transition blends the incoming ellipsoid with a single refraction through the sheet, so reflections and the shadow remain approximate. Creator review of muted motion and realism is open.

**Performance.** Windows, Intel Iris Xe, headless browsers, Lab, Surface-level, 1280 × 720, inspector open, 1/100× from contact. Compare the same prescribed fall on Stone and Glass at +44 to +47 ms. The original Stone lens has disappeared by +25 ms. The Glass film remains attached through the end. The targets have different framing and shading, so the difference includes more than the cost of updating geometry.

| Browser | Stone control | Glass |
| --- | ---: | ---: |
| Chrome 159 WebGPU | 16.7 ms | 16.7 ms |
| Chromium 160 WebGL 2 | 116.7 ms | 163.3 ms |

These frame intervals include browser scheduling. The fallback exceeds the 33.3 ms goal and can miss the entire impact at 1×. Use fine steps to inspect onset. Each update evaluates one profile with 64 intervals and 96 sectors. No stored history, background job, quality changes or secondary drops.
