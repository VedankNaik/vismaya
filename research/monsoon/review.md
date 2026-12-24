# Single-drop review for the creator

[Issue #20](https://github.com/VedankNaik/vismaya/issues/20) · 24 December 2026 · Windows, Intel Iris Xe · [Scene 5f705fb](https://github.com/VedankNaik/vismaya/tree/5f705fba589914c84ca59efa3d5f1bfc6f946b5a) · Model `monsoon-single-drop-1`

## Reproduce the runs

Follow the [studio walkthrough](../../apps/studio/README.md#launch) at 1280 × 720, muted. Reset before each run. Keep seed 1, still air, room-temperature fresh water, stationary targets, full detail and default optics. Use sphere drag and 5% initial stretch for prescribed drips. Start from rest except B. Use the Inspector to load the listed cases. Times below are scene milliseconds. The first camera is also the timing view.

| Case and inputs | Light and views | Event | Useful offsets in ms |
| --- | --- | ---: | --- |
| [A](formation.md) · Stone, dispenser 50 µL/s at 120 mm | Lab, Source macro and Tracking | Detach 1329.132 | −11, −1, 0, +1, +10 |
| [B](single-drop.md) · Stone, 4.7 mm, 110.3625 mm gap, 0.35 m/s | Daylight, Tracking and Surface-level | Contact 118.911 | Release, 15 and 30 ms into flight, then −1, 0, +1 |
| [C](glass.md) · Smooth OTS reference, 2.4 mm, 118.927 mm gap | Lab, Surface-level and Macro | Contact 156.918 | 0, +3.379, +10, +15 |
| [D](limestone.md) · Savonnières reference, 2 mm, 52.2115 mm gap | Lab, Surface-level and Macro | Contact 103.774 | 0, +2.8, +10, +3000, +8000 |
| [E](basin.md) · Puddle, 4.7 mm, 110.3625 mm gap, Model refill, 3 mm | Daylight, Surface-level and Macro | Contact 150.414 | 0, +8, +20, +29.628, +38, +100, +250 |
| [Breakup](splash.md) · 120-grit Glaco, 2.4 mm, 227.8866 mm gap, 0° | Lab, Surface-level and Macro | Contact 218.205 | 0, +2.5, +3, +12, +25, +45 |

Step at 0.05 ms across each event. Compare matched stills to 1× and 1/16× playback. The evidence on the development laptop is in the ignored `playwright-report/monsoon-review/` folder. Load the local JSON for the named case and camera. The PNG names use microseconds relative to the event. Live samples use the rate divisor. The local readings and timing logs accompany the images. No captures are committed.

## Physical results

The linked case notes give the equations, source figures, fluid properties and assumptions. These are [provisional targets](single-drop.md#measurement-and-approval-record). No prediction earns independent validation from these runs. Values read off plots include reading allowances. Experimental repeat scatter is unavailable.

| Target | Result and scope |
| --- | --- |
| Volume ≤1% of supply | **Approximated** physical distribution. A at detachment, 59.79 + 6.66 vs 66.46 µL, 0.015% difference. B retains 54.36 µL in flight, 0% displayed loss. C receives 7.24 µL at contact and shows 7.23 vs 7.238 µL at peak spread, 0.11%. D has 2.619 + 1.570 vs 4.189 µL at 3 s, 0% displayed difference. E receives 54.362 µL, within 0.01% of supply. Breakup has 7.03 + 0.201 vs 7.238 µL at +12 ms, 0.10%. Rounding is ±0.005 or ±0.0005 µL per reading. No independent mass measurements. Original preview compression has no transfer ledger. |
| Impact velocity ≤2% | **Approximated** for B. The independent numerical integration in `node research/monsoon/drip-reference.ts` gives 1.50194 vs 1.5019 m/s displayed, 0.003% difference within 0.00005 m/s rounding. Physical error is unknown. C, D and breakup have **Experimental** flight outside the 4.3–5.1 mm range and use fitted speeds. |
| Oscillation frequency ≤5% | **Approximated** for B. 29.63 ms or 33.75 Hz vs about 30 ms or 33.33 Hz in Timusk Fig. 2, about 1.25% nominal frequency difference. The 10 ms strobe spacing and ±0.4 mm diameter range prevent a 5% validation claim. |
| Maximum spread ≤10% | **Calibrated** C, 6.758 vs 6.75 ±0.2 mm, 0.12%. **Calibrated** D, 3.800 vs 3.8 ±0.1 mm, 0% nominal. The measured span and equal-area diameter differ on an irregular edge. Both peaks informed the fits. |
| Ripple speed ≤10% | **Approximated** E, 12 mm component, 0.229 m/s at 3 mm and 0.193 m/s at 1.5 mm. Crest travel over +8 to +28 ms checks the implementation. No matched independent speed or error estimate. |
| Crown and rebound heights ≤15% each | **Approximated** E, +8 ms attached rim 1.020 mm, maximum centre rebound 0.480 mm by construction. No tall crown or jet. No matched heights, so error is unknown. **Experimental** breakup height and timing. The rough versus smooth splash decision alone is **Calibrated** at 2.05 m/s. |
| Contact synchronization ≤0.5 ms | **Approximated** geometry. At −0.05 ms the C–E gaps are 0.074, 0.050 and 0.073 mm. Transfer coincides with zero gap on the 1 µs clock. The footprint, contact diameter and cavity depth grow from zero to 1.158, 0.715 and 0.097 mm by +0.05 ms. The first measurable response is within one 0.05 ms step. Subpixel onset and external timing error remain unresolved. |

The dispenser neck at −1 ms is 0.526 mm versus about 0.44 ±0.08 mm in a different feed, about 20% wider. Dispenser formation is **Approximated**. Tile adhesion, weathered laterite and extrapolation outside the listed impact conditions are **Experimental**. Limestone preserves a cap above a pinned contact line. It supplies no validation for laterite.

## Functional checks

Typechecking and the build passed. Vite warned about an 852.51 kB minified bundle. All 67 Playwright tests passed in 2.3 minutes with two workers, 90 s timeout and the installed Chrome channel muted. Run `pnpm test --workers=2 --timeout=90000` for the default Chromium suite.

- [Formation](../../tests/formation.spec.ts) replaces a 10 µL/s feed with 100, rejects 101 and cancels a running tile feed. The prescribed drop returns at time zero and reaches contact at 150.414 ms.
- [Replay](../../tests/experiment.spec.ts) restores the custom tracking orbit. Loading invalid files preserves the active experiment. Stone recoil at +10 ms and 1.5 mm refill at +30 ms reproduce from −6 ms at both speeds and both angles. Within each 460 × 340 crop, fewer than 60 pixels may change by over 20 green levels.
- [Breakup](../../tests/splash.spec.ts) repeats the 3 mm diameter stress case at the eight-bead limit, seeks back before contact and resets. The 2.4 mm run returns the same counts and volumes with full and reduced geometry, including seven beads carrying 0.201 µL at +12 ms. The cap stays attached on smooth Glaco.
- In the local `replay.mts` check, replay at 1/16× to 150 ms before and after cancelling a 100 µL/s tile feed. The 4.7 mm drop returns with the same 0.600 mm gap and 54.36 µL airborne. At 3 mm on rough Glaco, replay from zero to about +12 and +46 ms at Full, Reduced and Full again. All visible readings matched across passes, including 0.473 µL in eight flying beads and then eight landed beads.

## Visual observations

Open the local `index.html` for paired views from 120 crops and 12 experiments. The separate `motion/` series contains 1,374 browser frames from muted 1× and 1/16× playback. In B the fixed low camera loses the early flight, so the second motion angle uses Tracking with a 95 px upward drag. Live samples can skip frames. Use the paused series for exact timings.

- **Formation and flight.** The thin neck still meets the bulb at −0.05 ms. A gap opens at separation and the tip rounds off. The sharp optical join and the isolated tip pixel deserve review. The drop exits the Source macro crop. Tracking follows it. From 0 to 15 to 30 ms the prescribed drip shortens and lengthens with its glint. The canopy stretches at the lower edge.
- **Solids.** No early stain, doubled bead or obvious gap in the contact pairs. The glass lip blends into the slide from the side. Macro exposes its annular highlight. On limestone the centre rises while the edge holds. A shallow cap remains at 3 s and leaves an irregular dark mark at 8 s. Split highlights on the rim and the change in shading during flattening are visible. The rough-glass beads clear the sheet at +3 ms. The close crop loses outer landings.
- **Water.** The first disturbance stays under the drop. The near lip hides the bottom in profile. The canopy bends around a nearly circular bowl, then clears behind the wave. The 12 mm component moves from 8.590 to 15.445 mm between +8 and +38 ms, or 0.2285 m/s. Dark specks appear at the bottom of the live 1/16× Macro crop near bed contact. Fine bright points along the rim vary. The rings start very regularly but their spacing changes. Local edge shimmer remains a concern. The 1× samples skip much of the refill.

## Performance

Headless, Inspector open, 1280 × 720 drawing buffer, no screenshots during timing. Start A at −8 ms and play at 1/500×. Start B at −55 ms and the impacts at zero, all at 1/100×. Read the displayed mean interval five times about 820 ms apart. The table gives median and range in ms. These short windows include scheduling and can share frames. They cannot establish worst-case latency.

| Run | Chrome 159 WebGPU | Chromium 160 WebGL 2 |
| --- | ---: | ---: |
| A | 16.7 (all) | 78.6 (73.8–83.3) |
| B | 16.7 (all) | 130.0 (106.7–133.3) |
| C | 16.7 (16.7–19.2) | 116.7 (106.7–120.0) |
| D | 16.7 (16.7–17.2) | 106.7 (106.6–133.3) |
| E | 31.3 (23.8–34.4) | 156.7 (116.7–163.3) |
| Breakup | 16.7 (all) | 143.3 (136.7–146.7) |

One WebGPU sample in E and all 30 fallback samples exceeded the 33.3 ms goal. Use stepping on the fallback. Flight uses at most 2,500 intervals. The film uses 64 × 96 subdivisions and the basin 256 × 160. Only the eight secondary meshes switch detail (32 × 20 to 12 × 8). No automatic reduction or asynchronous solver jobs.

## Decision still open

[Creator review #21](https://github.com/VedankNaik/vismaya/issues/21) should confirm the earlier 01A observation decision on this revision, assess the 01B neck and optics and the 01C contact, breakup and water artifacts, and explicitly accept or return the missing measurements and frame-time misses. No realism sign-off is implied. Showers remain blocked.
