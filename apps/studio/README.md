# Monsoon rain playground

[Issue #2](https://github.com/VedankNaik/vismaya/issues/2) follows one drop from release to first contact. Wet marks and ripples come in later milestones.

## Launch

From the repository root, use Node.js 24 and pnpm 12. Run `pnpm install --frozen-lockfile` once. Then run `pnpm dev` to open the studio in your default browser. Keep the Vite terminal running during review.

## Repeat a fall

1. Choose **Stone** on the left or **Puddle** on the right. Either choice returns the drop to rest above that surface.
2. Select **1×** for normal speed or **1/16×** for slow motion. Press **Play**. Press again to pause or resume. Playback holds at contact. Press **Replay** to repeat.
3. Drag the timeline back one tick from the end. At 0.142 s the drop should still be airborne. Press **Step forward** to advance 1/120 s and inspect contact at 0.150 s. Compare the landing point at both speeds.
4. **Reset** restores stone, 1× and scene time zero. Seed 1, fixed daylight, still air and the comparison camera are constant. Each run starts with no earlier contacts.

The studio samples the drop directly from scene time using [NASA Glenn’s free fall model](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/free-falling-objects/). This short fall uses a constant 9.81 m/s² and ignores air resistance. The drop starts about 11 cm above the selected surface. Its 4 mm radius is exaggerated for inspection. The fixed camera uses a procedural sky, a simplified lens effect and a contact shadow. The stone is flat around its landing point, 3 mm above the standing water.

## Checks

Run `pnpm exec playwright install --only-shell chromium` once for browser checks. Use `pnpm test` to exercise the controls and the failure screen, `pnpm typecheck` to check TypeScript and `pnpm build` to build the studio.

### Local review on 18 December 2026

Windows, seed 1, comparison camera, 1280 × 720 drawing buffer. The graphics readout shows the active backend, drawing dimensions and average interval between successive rendered frames. It holds the last sample while idle. The figures below are samples from 1/16× playback, including browser scheduling.

| Browser | Backend after initialization | Stone | Puddle |
| --- | --- | ---: | ---: |
| Installed Chrome 159.0.8154.108, headed | WebGPU | 16.7 ms | 16.7 ms |
| Playwright Chromium 160.0.8195.19, headless | WebGL 2 fallback | 106.7 ms | 100.0 ms |

Chrome showed both surfaces and held the drop at contact on each. The portrait check at 390 × 844 kept both landing points clear of the controls. Headless Chromium reported no WebGPU adapter. At the measured fallback rate a normal-speed fall can span only a couple of frames. Use slow motion or stepping to judge the approach. Other browser and GPU combinations remain unverified.

At 568 × 320, Playwright compared the visible landing area for each surface across both speeds. The center of the changed pixels stayed within two pixels and above the time readout.

Playwright checked startup and diagnostics, stepped to each contact, paused and resumed, replayed at both speeds, and reset the controls. With GPU and WebGL disabled, the studio explained the graphics requirement and suggested enabling hardware acceleration or switching browsers.
