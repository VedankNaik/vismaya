# Monsoon rain playground

Follow [one falling drop](https://github.com/VedankNaik/vismaya/issues/2) and watch it [darken dry stone](https://github.com/VedankNaik/vismaya/issues/3) or [bend the sky reflected in a puddle](https://github.com/VedankNaik/vismaya/issues/4).

## Launch

From the repository root, use Node.js 24 and pnpm 12. Run `pnpm install --frozen-lockfile` once. Then run `pnpm dev` to open the studio in your default browser. Keep the Vite terminal running during review.

## Watch the drop recoil

Press **Reset**, select **Surface-level** and set **Speed** to **1/16×**. Press **Contact** and **Play**. Watch the uneven rim at +9 ms and the low crest near +38 ms. Open **Inspector** and press **Peak spread** to inspect the widest footprint. In **Macro**, follow the smaller waves across the reflected sky.

For a full bounce choose **Stone sample → Water-repellent coating**, then **Tracking**, **Contact** and **Play**. Playback ends at the next touch. **Uncoated stone** is the default and holds at +100 ms. Both are [experimental responses](../../research/monsoon/stone.md). Choose **Original preview** for the earlier compression and wet mark, or **Savonnières** for porous uptake.

At the uncoated hold, orbit in **Macro** to follow the [wet trace](../../research/monsoon/stone-settling.md) beside the crack. **On stone** includes both the mobile film and water caught in the exposed grain. **Contact diameter** and the four radii measure the mobile film. Reset clears both.

## Reopen a local experiment

Open **Inspector** and click **Save experiment**. The JSON records the last applied inputs and the displayed frame. Edit fields and press **Apply release** or **Start feed** first if those changes should be included. Choose **Load JSON** to restore the paused frame, including a manually orbited or flown camera. The file stays on the device. Unsupported versions, out-of-range settings, times beyond the run and files larger than 16 KiB leave the current experiment intact.

For a matched pair, use a clean checkout, restart the studio after changing revisions and keep the viewport and backend fixed. At 1280 × 720, select Puddle, 4.7 mm drip, Model refill and 1.5 mm. Pick Macro, jump to Contact and step forward three times at 10 ms. Save at 180.414 ms. Capture the local frame, press Reset, load the JSON and compare the canopy around the same centre. Seek to −6 ms and play through refill at 1× and 1/16×. See [the browser checks](../../tests/experiment.spec.ts) for this comparison and stone recoil.

Version 1 uses model `monsoon-single-drop-1`, seed 1, room-temperature water and still air. It stores SI release inputs, feed rate in m³/s, depth in mm, grain direction in degrees, microsecond time and step, speed divisor, camera position and orientation, lighting, lens and bead detail. The revision identifies Git HEAD at server start or build, or `unknown` outside a checkout. It excludes uncommitted changes. The local backend and window size remain device settings. Timed weather and showers are outside this format.

## Compare deposition and splash

On **Uncoated stone**, Inspector flags [deposition as an assumption](../../research/monsoon/stone-splash.md). A crest can rise while the rim stays attached. **Ejected** stays at zero because the splash threshold for this stone is unknown.

Choose **Glass** and **2.05 m/s comparison** in the inspector. Jump to contact, then step to +3 and +12 ms in **Surface-level**. Change **Glass finish** between 120 grit and Smooth without moving the clock. **Bead detail** changes tessellation. See the [breakup comparison](../../research/monsoon/splash.md) for secondary flights and water accounting.

## Watch the puddle refill

Choose **Puddle**, open **Inspector**, select **4.7 mm drip** and enable **Model refill** at the default **3 mm** depth. Jump to **Contact**. Inspect the raised lip from **Surface-level** at +8 ms and follow the canopy in **Macro** at +38 ms. Repeat at **1.5 mm** to see the centre refill later. Switch to **Stone** for the same fall. See [Experiment E](../../research/monsoon/basin.md) for measurements and limits.

## Watch water soak into limestone

1. Choose **Stone**, open **Inspector** and press **2 mm limestone reference**. This loads Savonnières limestone and a prescribed fall. To keep a custom release or a pendant feed, change **Stone sample** to **Savonnières** instead.
2. Select **Lab** and **Surface-level**. Press **Contact** and step across 103.774 ms at 0.05 ms intervals. The inspector transfers 4.19 µL from **Airborne volume** to **On stone**. For a feed, **Delivered** is the sum of **On stone**, **Absorbed** and **Ejected**. Count the residue separately.
3. Press **Peak spread** for +2.800 ms. The contact diameter reaches 3.800 mm. Return to **Contact**, then step forward 10 ms. The rim drains inward and the centre rises while the edge holds. Switch to **Top-down** in daylight to inspect the outline. Replay muted at 1× and 1/16×, then use 1/500× to pause during recoil.
4. At 1×, follow the shrinking cap over the dark grain. At +3 s about 2.62 µL remains. Use **End** on the slider for depletion at +8 s. Check the dry surface with **Reset**. The original 100 ms preview remains available under **Stone sample**.

See [Experiment D measurements and limitations](../../research/monsoon/limestone.md). Weathered laterite still needs its own measurements.

## Measure spread and recoil on glass

1. Choose **Glass** in the playback bar, open **Inspector** and select **2.4 mm reference**. This resets the release and selects a smooth, water-repellent glass slide. Select **Lab** and **Surface-level**.
2. Press **Contact** and step backward and forward by 0.05 ms. Watch the lower pole meet the slide at 156.918 ms. **Footprint** measures the diameter touching the slide. **Liquid width** includes the overhang and **Liquid height** includes the raised rim. **On glass** takes over from **Airborne volume** at contact. For a feed, **Delivered** describes the same transfer.
3. Press **Maximum spread** to pause at +3.379 ms. Switch to **Top-down** to see the ring. Return to **Contact** and step forward 10 ms to see the recoil. Change **Wetting** to **Hydrophilic** at this instant to hold the contact line while the rim subsides. Both samples have the same smooth finish. Use **End** on the slider to see the settled profile.
4. Restore **2.4 mm reference** and compare muted replay at 1× and 1/16×. Use 1/100× or finer for the rim. Switch off Lab for daylight. Selecting another target keeps the release. **Glass** also accepts a custom release or a pendant feed.

See [Experiment C measurements and limits](../../research/monsoon/glass.md) for the coated slide comparison. Only the reference width curve through +15 ms is calibrated.

## Watch a pendant drop form

1. Open **Inspector**, choose **Dispenser** or **Terracotta tile** and set **Supply rate** to 50 µL/s. **Start feed** prepares one empty source above the selected target and pauses at zero. Choose **Source macro** and **Lab**, then press **Play**.
2. **Detach** pauses at separation. Select 1 ms steps and go back one step to see the narrow neck. Compare with 10 ms earlier, then jump back to separation and step forward 10 ms to see the residue. Toggle Lab for daylight and orbit the edge. Choose **Tracking** to follow the drop or **Macro** to inspect contact.
3. Compare **Release interval** (empty source to first separation), **Equivalent diameter** and **Release volume** at 25 and 100 µL/s. Each new feed replaces the previous run. Inputs accept whole µL/s from 10 through 100. Invalid edits leave the active experiment alone.
4. Check **Supplied** against **On source** + **Airborne volume** + **Delivered**. All attached water stays on the source until pinch-off. The separated volume transfers to the target at contact. **Cancel feed** pauses at the last applied prescribed release. **Reset** returns to the original preset.

See the [Experiment A measurements, assumptions and photographic comparison](../../research/monsoon/formation.md) for [issue #14](https://github.com/VedankNaik/vismaya/issues/14).

## Repeat a fall

1. Choose **Stone**, **Puddle** or **Glass** in the bottom playback bar to restart the selected experiment above that surface.
2. Open **Inspector**. Both presets start from rest with a 110.3625 mm gap between the lowest point and the target. **4.7 mm drip** starts 5% taller than its equivalent sphere, with still-air drag. **8 mm original** preserves the spherical gravity-only comparison. Edit diameter (1–8 mm), gap (10–230 mm), downward speed (0–0.4 m/s), initial elongation (0–5%) and drag, then press **Apply release**. This pauses at release. Changing surfaces keeps the applied conditions.
3. Choose **Speed** (1×, 1/4×, 1/16×, 1/100×, 1/500× or 1/1000×). **Play** starts or resumes the fall. Pause at any point. Playback holds 100 ms after contact on the original stone preview, at depletion on limestone and 250 ms after contact on water. **Replay** repeats the selected fall.
4. The clock beside the slider shows elapsed scene time. **Contact** shows the signed time from first contact. Press it to pause at contact (150.414 ms for the drip, 150.000 ms for the original). Select **Step** (10, 1, 0.5, 0.1 or 0.05 ms) independently of speed. Step backward once at 0.05 ms to see dry stone or still water. Step forward twice to compare contact and the next instant. The slider arrow keys use the same interval. Drag to seek or use Home and End to reach either endpoint.
5. **Reset** restores the 8 mm original, stone, 1×, 10 ms steps and scene time zero. The view selection and lighting stay as chosen. Each run starts with seed 1, still air and no earlier contacts.

The inspector reports the gap below the moving lower pole and the center speed, holding the incoming **Impact speed** after contact. Compare **Airborne volume** from the current axes with **Initial volume** from the equivalent diameter. Flight width and height show the incoming shape at contact and clear afterward. Airborne volume clears after contact on the original prescribed stone and puddle runs. Zero elongation leaves the mode unexcited.

## Follow the oscillation

Select **4.7 mm drip**, enter **0.35 m/s** and apply. The inspector then reads **Comparable inputs** under **Faucet comparison**. It reads **Outside comparison** unless drag is on, the diameter is 4.3–5.1 mm, the speed 0.30–0.40 m/s and the elongation 5%, and **Period vs reference** is then unavailable. At rest with zero elongation, as the 8 mm original and Reset start, nothing is left to compare and the label reads **Faucet comparison unavailable**. The 4.7 mm preset starts at rest with 5% elongation, which reads Outside comparison. This only matches inputs before comparing the calculated period with the ≈30 ms label read from Fig. 2. It never validates the flight, and it is separate from **Flight model** (Approximated or Experimental), which depends on diameter and drag alone. This approximates the release speed in [Timusk, Fig. 2](https://thales.mit.edu/bush/wp-content/uploads/2022/09/Timusk_Applied_Optics_48_1212.pdf#page=3). In **Tracking**, drag straight up about 95 pixels to look across the path. Compare 0, 10, 20 and 30 ms with the strobe sequence, then use 1 ms steps around 15 ms to see maximum flattening. Pause, drag horizontally and toggle **Lab**. Check the highlight and inverted canopy while the dimensions hold. Choose Tracking again to restore the view.

Compare **Surface-level** and **Macro** at −1, 0 and +1 ms relative to **Contact** on both targets. Repeat at 1× and 1/16× on mute. A display frame can span much of a cycle at 1×. Use 1/100× or step on the slower fallback.

## Compare the same release in the laboratory

Choose **4.7 mm drip**, **Contact**, then **Lab**. This switches to neutral lighting, a plain backdrop and a simplified reflection. Exposure and focus remain fixed. The scale bar measures a horizontal length at the depth of the drop center, then the landing point once the bead disappears. Perspective changes the scale at other depths. Toggle **Lab** again to compare daylight at the same instant.

Choose a view in **Inspect…** above the scene. The inspection views follow the target selected in the playback bar. Camera magnification leaves the physical dimensions unchanged.

| View | What to compare |
| --- | --- |
| Macro | Magnified contact at a fixed angle. Step backward 1 ms, then through contact and compression. |
| Source macro | Magnified source and residue. For a prescribed fall this frames the release. |
| Profile | The entire path from the side. Compare the vertical gap and landing time. |
| Top-down | The footprint or ripple around the landing point. |
| Surface-level | The lower edge approaching the target. Like Macro, this frames the landing, so a high release starts outside the view. |
| Tracking | The camera translates with the bead and holds when paused. Use Home to inspect the release and Play to follow it down. |

Drag to orbit frozen contact. Orbiting in Tracking keeps following the drop from the new angle. Moving or looking in Free flight detaches the camera. Select the preset again at the same window size to restore the framing, or use **Overview** for both surfaces. Keep stills local.

## Inspect a suspended drop

The top bar controls the camera during playback and while paused. **Overview** opens on both surfaces. **Stone** and **Puddle** frame the corresponding landing areas. You can look at either one without changing the drop's destination, speed or scene time.

| Mode | Controls |
| --- | --- |
| **Orbit** | Drag across the scene to circle the landing point or change elevation. Overview uses the surface selected below. A close-up uses its own landing point. At low angles the view widens to keep the fall visible between the controls. |
| **Free flight** | Drag to look around. Hold **W/S** to move forward or back along the viewing direction, **A/D** to move sideways and **Q/E** to descend or rise. |

For a repeatable comparison, choose **Puddle** in both bars and step forward 13 times at 10 ms to 130 ms. Capture the view, orbit, then switch to free flight and move sideways. Select **Puddle** again in the top bar to restore the exact framing at the same window size. Compare the drop and shoreline with the first capture. Press **Play** to continue from that instant. Selecting a preset keeps your camera mode.

## Checks

Run `pnpm exec playwright install --only-shell chromium` once for browser checks. Use `pnpm test` to exercise the controls and the failure screen, `pnpm typecheck` to check TypeScript and `pnpm build` to build the studio.

### Experiment B · prescribed flight, 20 December 2026

[Issue #13](https://github.com/VedankNaik/vismaya/issues/13) at `107ffb0`, seed 1, interactive preview. Use [Follow the oscillation](#follow-the-oscillation) for the 4.7 mm case. Keep the 110.3625 mm initial gap, 5% elongation and drag enabled. Compare both targets from release to contact. The puddle is 3 mm deep at the landing.

**Functional.** Playwright found the same period, changing axes and volume over both targets. At 0.35 m/s both showed a 0.074 mm gap one 0.05 ms step before contact. At 118.911 ms the gap closed, the stone darkened or the water reflection bent, and stepping back and forward restored the same view. Orbit changed the interior of the paused drop. Restoring Tracking restored the image. From rest the moving pole touched at 150.414 ms versus 150.396 ms with zero elongation. The 8 mm original still reaches 1.4715 m/s at 150.000 ms.

**Physical model.** Use fresh water near 20 °C, density 998 kg/m³, surface tension 0.0728 N/m and viscosity 0.001 Pa·s as in the [research note](../../research/monsoon/single-drop.md#flight-from-a-drip). For equivalent radius R, the [quadrupole equations (2–3)](https://thales.mit.edu/bush/wp-content/uploads/2022/09/Timusk_Applied_Optics_48_1212.pdf#page=2) give decay β = 5μ/(ρR²) and damped angular frequency ω = √(8σ/(ρR³) − β²). Start at maximum elongation with zero deformation speed. For vertical scale s, the horizontal scales are 1/√s. This assumes a small axisymmetric disturbance with no higher modes, aerodynamic deformation or breakup.

Gravity is 9.81 m/s². For still air at 1.204 kg/m³ and 0.0000181 Pa·s, apply [Schiller–Naumann sphere drag](https://publications.lib.chalmers.se/records/fulltext/238797/238797.pdf#page=25) to the equivalent diameter D. Downward acceleration is g − 3ρ_air C_d v²/(4ρD), with zero drag at rest. Use C_d = 24(1 + 0.15 Re^0.687)/Re through Re = 1000 and 0.44 above. Ignore buoyancy and changing projected area. This is a short fall in still air. Incoming rain, neck separation, wind and terminal speed remain untested.

| Quantity | Observation and uncertainty | Assessment |
| --- | --- | --- |
| Airborne volume | At 0, 15 and 30 ms the ellipsoid held 54.36 µL against 54.36 µL supplied (πD³/6). Height went from 4.935 to 4.468 to 4.928 mm. | 0% displayed imbalance, rounding below 0.02% of supply, target ≤1%. Volume conservation is an analytical identity through contact. The physical shape and retained volume are **Approximated**. |
| Frequency | The 29.63 ms or 33.75 Hz is the analytical period from equations (2–3). The ≈30 ms or 33.33 Hz is a label read from Fig. 2 by eye, so it is a reading, not a measured period of this model. The 10 ms strobe and 4.7 ± 0.4 mm sizing limit precision. Timusk estimates ±4 ms for the calculated period. | Nominal difference 1.25%, target ≤5%. **Approximated**. The 5% extension uses the observed 10% peak-to-peak excursion. The 0.35 m/s release lies in the reported 0.3–0.4 m/s range. Exact speed, neck history and flash geometry are unmatched. |
| Impact speed | 1.5019 m/s with the faucet estimate, 1.4617 m/s from rest, displayed to 0.0001 m/s. A separate 1 µs Runge–Kutta calculation agreed to the displayed precision for these equations. | **Approximated**. No matched independent velocity measurement. Physical error against the ≤2% target is unknown. |
| Contact synchronization | Zero observed scene-time offset between geometric contact and first response, bracketed to 0.05 ms. First crossing rounded up to a microsecond, then the lower pole placed on the target. | Within the ≤0.5 ms internal target. Absolute physical contact time is **Approximated**. No independent landing trace. |

Flight predictions outside 4.3–5.1 mm or with drag disabled are **Experimental**. The faucet comparison is the narrower question of whether the inputs match the figure. No release height is validated. The original no-drag shot is a continuity reference.

**Visual.** Local Chrome WebGPU captures at 1× and 1/16× on mute, plus matched steps in daylight and Lab. From the side the shape passed through round, flattened and lengthened again without an obvious snap. In Tracking the highlight moved with the upper edge. The inverted canopy shifted during orbit. At −1, 0 and +1 ms, Surface-level showed the closing gap more clearly than Macro. The first mark was abrupt and the puddle ring faint in Lab. Normal-speed captures skipped much of the cycle. The fine rim showed aliasing and the canopy stretched at oblique angles. The shader traces entry and exit with index 1.333 and approximates Fresnel reflection. It uses a flat ground projection, simplified shoreline and reflected light near total internal reflection. It omits internal bounces and the bright caustic in Fig. 2. The prototype compression can show a bright disc late in collapse. It still removes the bead without tracking transfer. Creator review remains open.

**Performance.** Windows, Intel Iris Xe, 1280 × 720, headless, muted, Inspector open, Puddle in Lab Tracking at 1/100×. Sample the displayed interval about 4.75 s after Play. Chrome 159 WebGPU measured 16.7 ms before (`3d0c7a6`) and 16.7 ms after. Chromium 160 WebGL 2 measured 183.3 ms before and 173.3 ms after. These single samples show the fallback missing the 33.3 ms target. No adaptive quality changes.

Each release builds at most 2,500 midpoint steps of 0.1 ms. The first crossing uses at most seven refinements within a step. Playback samples the stored trajectory directly. A 1 mm drop from rest over 200 mm reached contact at 210.136 ms within the 250 ms budget. The inspector bounds inputs before applying a release. No asynchronous jobs to cancel. One 96 × 64 sphere shares the existing sky and stone maps. No additional render pass or simulation history across runs.

**Review follow-up at `e011019`.** The 0.35 m/s stone release replayed at 1× and 1/16×. Both showed 4.594 mm height, 54.36 µL and 0.5455 m/s at 20 ms. At 119 ms both showed +0.089 ms since contact and 1.5019 m/s incoming speed. Tracking restored the same impact image within the browser comparison tolerance. The inspector now marks experimental flight conditions.

The prototype lens already faded during compression before this repair. It is a fixed approximation of the 8 mm prototype's compression, not a prediction of the 4.7 mm drip's collapse. Compare the 4.7 mm preset from rest over the puddle in Lab at Surface-level from +14 to +25 ms in 1 ms steps. At +16 ms the bright white disc gave way to a muted reflection. The fade is a visual approximation. The flight and first contact remain fully opaque in the render pass, with transmission computed in the shader. Repeating the timing check gave 16.7 ms on WebGPU and 210.0 ms on WebGL 2.

**Repair review of issue #13.** Reference conditions: 4.7 mm, 110.3625 mm gap, 5% elongation, drag on, seed 1.

*Independent calculation.* Run `node research/monsoon/drip-reference.ts` with Node.js 24. It is self-contained, shares no code with `scenes/monsoon/flight.ts` and integrates the fall with fourth-order Runge–Kutta at 1 µs. It interpolates first contact inside the last microsecond and exits nonzero outside tolerance. Tolerances: contact within 1 µs of the Studio's displayed microsecond, incoming speed within 0.00005 m/s (half the last displayed digit), period within 0.005 ms of the displayed 29.63 ms. Results:

| Release | Contact, reference | Contact, Studio | Speed, reference | Speed, Studio |
| --- | ---: | ---: | ---: | ---: |
| 0.35 m/s, 5% | 118.9103 ms | 118.911 ms | 1.50194 m/s | 1.5019 m/s |
| Rest, 5% | 150.4140 ms | 150.414 ms | 1.46167 m/s | 1.4617 m/s |
| Rest, 0% | 150.3959 ms | 150.396 ms | 1.46150 m/s | 1.4615 m/s |
| 8 mm, no drag | 150.0000 ms | 150.000 ms | 1.47150 m/s | 1.4715 m/s |

The largest contact difference is 0.7 µs, from the Studio rounding up to the next microsecond. The largest speed difference is 0.00004 m/s. This checks the numerical integration of the stated equations. It does not check the equations against water, so the physical error stays unknown.

*Replay over both targets.* A Playwright test replays the 0.35 m/s release over Stone and Puddle at 1× and 1/16× in Lab, Tracking, from the side. It measures the rendered bead in pixels at 1280 × 720 and compares only relative values: the silhouette height must return within 2% of its release value at 30 ms, with the flattest frame within 0.85–0.96 of it and the width at least 3% wider. The same instant must render the same silhouette twice, and both targets and speeds must agree to 1 pixel on the upper and side edges. Observed on stone at 1/16×: height 173, 165, 161, 165, 173 pixels at 0, 10, 15, 20 and 30 ms (0.93 at the minimum), width 163 to 171 pixels and back. The rendered height was flat from 13 to 17 ms, so the measured minimum is centered at 15 ms against half of the 29.63 ms period (14.8 ms). At 1× the browser clock draws every 16 ms, so the samples are 0, 16 and 32 ms. A 32 ms frame is 2.4 ms past the period and still within the 2% tolerance. This checks the rendered silhouette, not the physics.

*Performance before the contact change.* Chromium 160 on WebGL 2 at 1280 × 720 reported 186.7 ms per frame about 4.75 s after Play. This was a single headless, muted sample with the Inspector open, Puddle in Lab Tracking at 1/100×. It misses the 33.3 ms target. The WebGL 2 fallback limitation stays open. Use stepping on slower graphics.

*Performance with the contact rim at `9c8388c`.* On Windows with Intel Iris Xe, use the same setup with a 4.7 mm drip at 0.35 m/s. At 4.75 s after Play, Chrome 159 WebGPU reported 16.7 ms and Chromium 160 WebGL 2 reported 220.0 ms. Sampling at about 11.6, 12.1 and 12.6 s to bracket impact gave 16.7, 17.2 and 16.7 ms on WebGPU and 206.7, 206.7 and 206.6 ms on WebGL 2. These are displayed frame intervals under concurrent test load. They do not isolate shader cost. The fallback still misses 33.3 ms. Keep slow playback and stepping available and leave fallback performance open.

*Visual replay.* Use [the capture recipe](../../tests/visual/13.json) twice from a fresh page. First run the listed controls on Stone. For the second pass prepend `comparisonControls` to choose Puddle. With sound off in each view, center nine frames on `eventUs` (118.911 ms). Advance playback by 16 ms of browser time between frames at 1× and 1/16×. This covers ±64 ms and ±4 ms of scene time. In Surface-level, also seek nine paused frames at `detailStepUs` intervals from −1 to +1 ms. The mark starts at zero area and grows after contact. At both speeds the center frame alone cannot establish continuity. For a separate reflection check, pause Tracking at 0, 15 and 30 ms and orbit the camera.

Image captures stay local and are not committed. The recipe `tests/visual/13.json` records the stone contact at 118.911 ms in Tracking and Surface-level for the separate visual review. No milestone or creator sign-off is implied.

#### First visible surface response

With the 4.7 mm drip at 0.35 m/s, compare Stone and Puddle from Surface-level. Step from 118.861 ms to 118.911 ms, then forward 1, 4 and 10 ms from contact. The response starts at the landing point with zero area. The inspector switches to contact on the same sample. The earlier prototype immediately showed a 9 mm wet radius or a 5.5 mm ripple crest.

For prescribed drips the starting footprint eases out to the prototype scale over two diameter transit times (about 6.26 ms in this example). The surface clips the lens into a widening cap. Its top initially descends at the impact speed and slows as the cap fades. The 25 ms cutoff and airborne calculation are unchanged. The first contact response is **Approximated**. It does not conserve transferred liquid or predict spreading, recoil or cavity formation. The original 8 mm reference settings retain their previous immediate response for comparison.

A narrow contact line follows the circle where the cap intersects the plane. It darkens the stone or tilts the puddle reflection until the wider response is visible. Its 0.6 mm edge softness is a rendering choice. The widening factor uses the first-order change of the horizontal radius of a volume-preserving ellipsoid near its initial shape. That approximation breaks down as the cap collapses.

### Laboratory comparison on 19 December 2026

Local [issue #12](https://github.com/VedankNaik/vismaya/issues/12) review at `bc22a6b` on Windows with Intel Iris Xe, seed 1, still air and the 110.3625 mm preset gap.

**Functional.** Playwright restored the same frozen 4.7 mm contact after orbit in Macro and Tracking. Returning to daylight restored the stone view. At 720p the Macro scale spanned about 72 pixels for 2 mm at the bead center. Changing the gap to 49.05 mm moved contact to 100.000 ms and the displayed incoming speed to 0.9810 m/s.

**Physical.** Initial water was 54.36 µL and 54.25 mg for the 4.7 mm drip, or 268.08 µL and 267.55 mg for the experimental 8 mm case. Both reached 1.4715 m/s at 150.000 ms. Contact is rounded to the nearest microsecond (at most 0.0005 ms rounding error). The gravity-only fall remains **Approximated**. No independent speed or contact measurement establishes physical error. Compression removes the visible bead without tracking transferred water.

**Visual.** In Chrome WebGPU, select Lab and compare Macro and Surface-level at 149, 150 and 151 ms with a 1 ms step. Local stills showed the airborne gap most clearly from the side. At contact the stone patch appeared abruptly. The water ring was faint against the plain reflection. The lower edge stayed on the target during the first millisecond of compression.

**Creator review, 20 December 2026.** At `d2a992f`, the creator confirmed that the Phase 01A controls and views provide enough visibility to inspect future water physics. Fluid realism, physical accuracy and performance limitations remain open for [the single-drop review](https://github.com/VedankNaik/vismaya/issues/21).

**Performance.** Headless Playwright, muted puddle playback at 1/100× with Inspector open, 1280 × 720 drawing buffer. Read the studio's frame interval about 4.75 seconds after pressing Play. These are individual samples. Use stepping on the slower fallback.

| Browser and backend | Daylight Overview, 8 mm baseline `8cb1a28` | Daylight Overview, 8 mm | Lab Tracking, 4.7 mm |
| --- | ---: | ---: | ---: |
| Chrome 159 WebGPU | 16.7 ms | 16.7 ms | 16.7 ms |
| Chromium 160 WebGL 2 | 196.7 ms | 173.3 ms | 183.3 ms |

The preview draws one view at the canvas's CSS dimensions. Work is bounded to one analytical sample per update, one 48 × 32 sphere, the 100 × 160 ground mesh and a flat water plane. Two 1024² stone maps and a 768² sky map are shared between views. No secondary droplets, simulation history, simultaneous views or adaptive quality changes.

### Contact inspection on 19 December 2026

Local review of [issue #11](https://github.com/VedankNaik/vismaya/issues/11) at `6246638` on Windows, Intel Iris Xe, seed 1, fixed daylight, still air and the 8 mm prototype. Use the steps above on each surface in Overview and the matching close-up.

**Playback.** Playwright crossed first contact in both directions at all five intervals. On the puddle, each speed reproduced 150.000 ms after replay, a five-minute browser-clock pause at 120 ms, a seek to 130 ms and another 20 ms of scene time. The open inspector left both landings clear at 568 × 320.

**Resolution.** The playback clock rounds elapsed time from the start of each run or rate change to the nearest microsecond. The model samples the analytical fall directly in seconds. There is no integration step. The minimum manual step is 0.05 ms. Pointer seeking depends on slider width and continuous playback depends on rendered frame intervals. Use **Contact** to bypass both limits.

**Physical evidence.** The inspector reported a 0.074 mm gap at 149.950 ms and zero gap with 1.4715 m/s incoming speed at 150.000 ms. Both rendered responses first appeared at the zero-gap sample. The observed synchronization difference was 0 ms within a 0.05 ms sampling interval. This checks internal timing only. The gravity-only fall is **Approximated**. No matched physical measurement establishes contact-time or speed error. The prototype still omits drag, deformation in flight and fluid transport.

**Matched views.** In local Chrome WebGPU stills at those two instants, the first dark patch extended around the stone bead. A bright arc appeared below the puddle bead in Overview and was faint at the steeper close-up angle. The last airborne gap was too small to resolve by eye at 720p. Creator review remains open.

**Performance.** With the inspector open in Overview, muted puddle playback at 1/100× and a 1280 × 720 buffer, headless Chrome 159 on WebGPU reported 16.7 ms per frame. Headless Chromium 160 on WebGL 2 reported 206.7 ms. These are individual samples. The fallback can skip the whole approach at 1×. The earlier camera measurements below used 1/16×.

### Camera review on 19 December 2026

Playwright reviewed [issue #5](https://github.com/VedankNaik/vismaya/issues/5) at `acfb961` on Windows with Intel Iris Xe graphics, a 1280 × 720 buffer, seed 1, fixed daylight and still air. The runs used muted playback at 1/16×.

**Playback.** Orbit and flight worked during the fall and while paused. In a separate browser clock check, a five-minute pause held the drop at 0.120 s. Two animation frames after pressing Play the readout showed 0.121 s.

**Matched views.** On `acfb961`, choose Puddle in both bars and step forward 16 times at the original 120 Hz before orbiting. In each browser, returning to the puddle close-up at 0.133 s restored the bead and shoreline. Across rows 100–559, zero pixels changed by more than 20 green-channel levels between the two local captures. Over 300,000 pixels crossed that threshold during orbit in each run. Comparisons were within each browser.

**Visual limits.** The release stayed below the toolbar when tilting the camera. The mirrored canopy stretches at oblique angles and the edge of the finite ground is visible near the horizon. The sphere, lens and fall model retain the prototype approximations. This review covers camera behavior only.

**Performance.** The studio reported the following sampled frame intervals. The earlier puddle review below supplies the baseline. Use stepping on the fallback for short events.

| Browser and backend | Earlier overview | Overview | Puddle close-up |
| --- | ---: | ---: | ---: |
| Chrome 159, WebGPU | 16.7 ms | 16.7 ms | 16.7 ms |
| Headless Chromium 160, WebGL 2 | 156.7–186.7 ms | 176.7 ms | 146.7 ms |

### Puddle review on 18 December 2026

The alternating arcs in [figure 1 of McKee and Tomé’s *Ripples from a Splashing Drop*](https://cdn.ima.org.uk/wp/wp-content/uploads/2018/04/Ripples-from-a-Splashing-Drop-from-MT-April-2018.pdf#page=1) guided the spacing and contrast. The playground tilts the water normal to reflect different parts of the sky. The leading ring starts 5.5 mm from the drop center and travels at 0.24 m/s. A damped 12 mm wave follows it. These values are visual approximations. The surface stays flat, the bead flattens over 25 ms and the shore clips the waves without reflecting them.

Playwright review of `4f5558b` on Windows, muted, seed 1, still air, fixed daylight, comparison camera and 1280 × 720 drawing buffer. Matched local Chrome stills showed the following.

| Scene time | What changed |
| --- | --- |
| 0.142 s | The bead hung above a smooth blue patch of sky framed by trees. |
| 0.150 s | A bright lip and dark arc appeared directly under the bead. Water farther out stayed smooth. |
| 0.250 s | The bead was gone. A narrow band of reflected foliage curved around the far crest. |
| 0.400 s | The center was calm again. The outer ring reached the shore and its near edge passed behind the playback controls. The stone stayed dry. |

At 1/16×, Chrome 159 on WebGPU reported 16.7 ms per frame. The thin canopy detail varied along the crest, with no obvious flicker in successive samples. Headless Chromium 160 on WebGL 2 reported 156.7 ms per frame. Screen capture sampled too few frames there to judge shimmer reliably. Use stepping on the fallback. Pause held the ripple, both speeds reproduced the final ring and reset restored still water. Only the comparison camera was available.

On 19 December, a muted Playwright recheck of `b4c6b25` used the same framing and conditions. Headless Chromium 160 reported 186.7 ms per frame on WebGL 2 at 1/16×. To inspect shimmer, I advanced the browser clock in 32 ms increments and compared 15 local stills from 0.250 to 0.278 s. The thin reflection of the canopy varied in contrast but stayed on the moving crest without obvious flicker. By 0.400 s the earlier crest position showed clear sky again. Reset cleared the outer ring.

### Stone review on 18 December 2026

The [dry and partly wet rock examples in Rendering of Wet Materials](https://graphics.ucsd.edu/~henrik/papers/rendering_wet_materials/) informed the contrast between exposed and damp stone. The studio uses seeded mineral patches and fine branching cracks. Wetting reduces the existing grain's reflectance. Local variations in the stone break up the edge. The drop flattens over 25 ms and the nominal wet radius grows from 9 to 13 mm over 100 ms. These are visual approximations for inspection. There is no fluid transport, drying or pooling.

Playwright review of `2ebf39b` on Windows with sound muted, seed 1, still air, fixed daylight, comparison camera and a 1280 × 720 buffer. The local Chromium stills showed the following.

| Scene time | What changed |
| --- | --- |
| 0.142 s | The bead was above dry, mottled stone. Fine cracks were clearest near the foreground. |
| 0.150 s | A small dark patch appeared beneath the bead, extending past its shadow on both sides. |
| 0.250 s | The bead was gone. The ragged edge had spread, with grain still visible through the center. The reflected sky stayed still. |

Pause held the mark, replay reproduced it and reset cleared it. At 1/16×, installed Chrome 159 on WebGPU sampled 16.7 ms per frame. Headless Chromium 160 on WebGL 2 sampled 163.3 ms per frame, slow enough to miss the compression at 1×. Use stepping for that comparison. Distant cracks soften at this angle, and the first wet footprint appears all at once. Only the comparison camera was available for this review.

### Original fall review on 18 December 2026 (issue #2)

Windows, seed 1, comparison camera, 1280 × 720 drawing buffer. The graphics readout shows the active backend, drawing dimensions and average interval between successive rendered frames. It holds the last sample while idle. The figures below are samples from 1/16× playback, including browser scheduling.

| Browser | Backend after initialization | Stone | Puddle |
| --- | --- | ---: | ---: |
| Installed Chrome 159.0.8154.108, headed | WebGPU | 16.7 ms | 16.7 ms |
| Playwright Chromium 160.0.8195.19, headless | WebGL 2 fallback | 106.7 ms | 100.0 ms |

Chrome showed both surfaces and held the drop at contact on each. The portrait check at 390 × 844 kept both landing points clear of the controls. Headless Chromium reported no WebGPU adapter. At the measured fallback rate a normal-speed fall can span only a couple of frames. Use slow motion or stepping to judge the approach. Other browser and GPU combinations remain unverified.

At 568 × 320, Playwright compared the visible landing area for each surface across both speeds. The center of the changed pixels stayed within two pixels and above the time readout.

Playwright checked startup and diagnostics, stepped to each contact, paused and resumed, replayed at both speeds, and reset the controls. With GPU and WebGL disabled, the studio explained the graphics requirement and suggested enabling hardware acceleration or switching browsers.
