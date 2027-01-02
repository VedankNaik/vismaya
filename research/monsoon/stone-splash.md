# Does uncoated stone splash?

For [#43](https://github.com/VedankNaik/vismaya/issues/43), keep the sheet intact on uncoated stone, including the 8 mm default. Inspector labels deposition an **Experimental** assumption. Zero ejected volume describes the model. The actual chance of ejection is unknown.

**Decision for [#21](https://github.com/VedankNaik/vismaya/issues/21)** — The creator still needs to accept this limitation for the reviewed revision or request matched experiments before approval. Keep stone spray disabled pending evidence.

## Visual review of the intact sheet

Start with [the settling comparison](stone-settling.md). Use daylight, seed 1, Full detail, Surface-level and Macro. Reset, change only the diameter and apply the release. Review the muted 1× and 1/16× replays alongside Peak spread and +38, +87 and +100 ms stills. The local captures at `600c133` apply here because only the Inspector explanation changed.

The 2 mm drop settles quickly with a small bright reflection. At 4.7 mm the raised edge flattens into a broad film. At 8 mm the side view separates the rim crests from the returning central rise at +38 ms. In Macro the bright spots sit on the continuous sheet with darker wet grain beyond it. No detached beads are apparent. Sampling at 1× can miss the retreat. The slow replay shows it most clearly at 8 mm.

## Physical limits

The sphere starts from rest 110.3625 mm above the stone with zero stretch and drag off. At 9.81 m/s² it contacts at 150 ms with speed U = 1.4715 m/s. For diameter D in metres use [room-temperature water](../../scenes/monsoon/flight.ts), ρ = 998 kg/m³, σ = 0.0728 N/m and μ = 0.001 Pa·s. The calculated Weber and Reynolds numbers compare inertia with surface tension and viscosity respectively.

| Diameter (mm) | We = ρU²D/σ | Re = ρUD/μ | Supplied (µL) |
| ---: | ---: | ---: | ---: |
| 2 | 59.37 | 2,937 | 4.189 |
| 4.7 | 139.51 | 6,902 | 54.362 |
| 8 | 237.47 | 11,748 | 268.083 |

- [Lee, Table 11.1 and Fig. 11.1](https://www.research-collection.ethz.ch/bitstream/handle/20.500.11850/155441/eth-48650-02.pdf#page=157) observed 2 mm drops deposit on [Savonnières limestone](limestone.md) at 0.5 and 1 m/s and splash at 3 m/s. The latter case has similar We (247) to the default but roughly half the Re (5,988), a quarter of the diameter and a different substrate. Even allowing 0.4 mm extra travel for the largest oscillation, the prescribed 230 mm gap and 0.4 m/s starting speed give a drag-free upper bound of 2.164 m/s.
- [Gipperich et al., Fig. 6](https://www.ilasseurope.org/ICLASS/ilass2010/FILES/FULL_PAPERS/157.pdf#page=5) used measured profile height and peak density. The rough-surface fit failed for water on many porous targets, including most ceramics. The rendered grain supplies neither measurement.
- [Quetzeri-Santiago et al., Fig. 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC6803702/#Fig1) observed splash on only the rough Glaco slide among four glass treatments at 2.05 m/s. Keep the [glass comparison](splash.md) separate. Neither its Weber cutoff nor its bead pattern establishes a stone outcome.

No matched onset speed, uncertainty interval or independent error estimate is available. To support one positive case, film repeated impacts from the side and above on an identified dry stone. Measure surface profile, wetting, uptake and incoming diameter, shape and speed. Count trials with detached water, state the detection limit and track separation positions, times, directions and volumes through landing. A threshold needs repeated speeds spanning both outcomes at each diameter.

## Browser checks

In Chrome WebGPU, reset and select **Glass → Bead detail** before switching back to **Stone** for each diameter. Repeat at Full and Reduced. Also run the **2.05 m/s comparison** on glass. Check Contact, Peak spread on stone, +12, +38 and +45 ms, seek back to +3 ms and press End. The measurements agreed across detail levels. Replaying at 1× and 1/16× reproduced each End reading. Reset restored the airborne 8 mm drop and cleared the surface.

- On stone, **On stone** includes the mobile film and trace. Ejected and absorbed volumes stayed at zero. At +100 ms the traces were 0.027, 0.207 and 0.602 µL in increasing diameter order.
- On rough Glaco glass, 0.201 µL was in flight at +12 ms, 0.054 µL at +38 ms and zero at +45 ms. **On glass** already counts returned water. The [switching check](../../tests/splash.spec.ts) also verifies that the same 2.4 mm release on uncoated stone retains its 7.238 µL at +12 ms.
- Against πD³/6, the largest absolute relative errors in the displayed totals were below 0.0051% on stone and 0.114% on glass. Count incoming water, water on the target and any still flying secondary drops once each. This checks conservation only.

## Frame times

The [settling measurements](stone-settling.md#frame-times) cover the unchanged render path. On Intel Iris Xe, Chrome 159 WebGPU, 1280 × 720, Full detail, the 8 mm run from +38 ms to End at 1/16× averaged 16.7 ms in both views. The four 60-interval samples had 95th percentiles of 16.8–16.9 ms. No stone particles, render passes or history were added. WebGL 2 timing remains unmeasured here.
