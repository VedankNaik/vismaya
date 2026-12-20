# Monsoon rain playground

Follow [one falling drop](https://github.com/VedankNaik/vismaya/issues/2) and watch it [darken dry stone](https://github.com/VedankNaik/vismaya/issues/3) or [bend the sky reflected in a puddle](https://github.com/VedankNaik/vismaya/issues/4).

## Launch

From the repository root, use Node.js 24 and pnpm 12. Run `pnpm install --frozen-lockfile` once. Then run `pnpm dev` to open the studio in your default browser. Keep the Vite terminal running during review.

## Repeat a fall

1. Choose **Stone** or **Puddle** in the bottom playback bar. Either choice returns the drop to its release above that surface.
2. Open **Inspector**. Both presets start from rest with a 110.3625 mm gap between the lowest point and the target. **4.7 mm drip** starts 5% taller than its equivalent sphere, with still-air drag. **8 mm original** preserves the spherical gravity-only comparison. Edit diameter (1–8 mm), gap (10–200 mm), downward speed (0–0.4 m/s), initial elongation (0–5%) and drag, then press **Apply release**. This pauses at release. Changing surfaces keeps the applied conditions.
3. Choose **Speed** (1×, 1/4×, 1/16×, 1/100×, 1/500× or 1/1000×). **Play** starts or resumes the fall. Pause at any point. Playback holds 100 ms after contact on stone and 250 ms after contact on water. **Replay** repeats the selected fall.
4. The clock beside the slider shows elapsed scene time. **Contact** shows the signed time from first contact. Press it to pause at contact (150.414 ms for the drip, 150.000 ms for the original). Select **Step** (10, 1, 0.5, 0.1 or 0.05 ms) independently of speed. Step backward once at 0.05 ms to see dry stone or still water. Step forward twice to compare contact and the next instant. The slider arrow keys use the same interval. Drag to seek or use Home and End to reach either endpoint.
5. **Reset** restores the 8 mm original, stone, 1×, 10 ms steps and scene time zero. The view selection and lighting stay as chosen. Each run starts with seed 1, still air and no earlier contacts.

The inspector reports the gap below the moving lower pole and the center speed, holding the incoming **Impact speed** after contact. Compare **Airborne volume** from the current axes with **Initial volume** from the equivalent diameter. Width, height and airborne volume show the incoming shape at contact and clear afterward. Zero elongation leaves the mode unexcited.

## Follow the oscillation

Select **4.7 mm drip**, enter **0.35 m/s** and apply. This approximates the release speed in [Timusk, Fig. 2](https://thales.mit.edu/bush/wp-content/uploads/2022/09/Timusk_Applied_Optics_48_1212.pdf#page=3). In **Tracking**, drag straight up about 95 pixels to look across the path. Compare 0, 10, 20 and 30 ms with the strobe sequence, then use 1 ms steps around 15 ms to see maximum flattening. Pause, drag horizontally and toggle **Lab**. Check the highlight and inverted canopy while the dimensions hold. Choose Tracking again to restore the view.

Compare **Surface-level** and **Macro** at −1, 0 and +1 ms relative to **Contact** on both targets. Repeat at 1× and 1/16× on mute. A display frame can span much of a cycle at 1×. Use 1/100× or step on the slower fallback.

## Compare the same release in the laboratory

Choose **4.7 mm drip**, **Contact**, then **Lab**. This switches to neutral lighting, a plain backdrop and a simplified reflection. Exposure and focus remain fixed. The scale bar measures a horizontal length at the depth of the drop center, then the landing point once the bead disappears. Perspective changes the scale at other depths. Toggle **Lab** again to compare daylight at the same instant.

Choose a view in **Inspect…** above the scene. The inspection views follow the target selected in the playback bar. Camera magnification leaves the physical dimensions unchanged.

| View | What to compare |
| --- | --- |
| Macro | Magnified contact at a fixed angle. Step backward 1 ms, then through contact and compression. |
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
