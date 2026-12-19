# Technical plan

## Workspace

Use one pnpm workspace with TypeScript and Vite. Create each part when it has a concrete use.

| Location | Purpose |
| --- | --- |
| `apps/studio/` | Private development controls, timeline, capture, comparison and export. Begin with the controls needed by the first playground. |
| `apps/gallery/` | Selected visitor experiences, built as a static site compatible with GitHub Pages. |
| `scenes/` | Individual settings, event sequences, cameras and presets. |
| `phenomena/` | Effects that have proved reusable across scenes. |
| `core/` | Shared rendering, time and audio behavior. |
| `assets/`, `research/`, `tools/` | Small optimized assets, research notes and production utilities. |

Build the gallery separately so it can load a [shared scene](adr/0001-shared-scene.md) without shipping the studio or local export tools. Publishing is a separate decision.

## Physical models

Follow the [TypeScript decision](adr/0003-model-physical-events-in-typescript.md). Keep computations local. Write application and model code in TypeScript, express shaders with TSL and use Web Workers for expensive background calculations when needed. No native build, Python process, external solver or service is required for this phase.

- Use SI units internally. In the inspector, show units at the scale of the experiment, including millimetres and milliseconds. Derive quantities such as mass and oscillation frequency from the independent inputs.
- Sample analytical motion directly at scene time. Replay history-dependent effects with fixed simulation steps and bounded checkpoints. A fine inspection step controls the observation time. Document the actual numerical resolution separately.
- **Natural** mode offers supported ranges and shows evidence for each model. Where validation is incomplete, show the current classification. **Experimental** mode allows deliberate extrapolation within safe computational limits and flags the affected predictions.
- Bound mesh resolution, particles, simulation work per update and memory for stored states. Report actual budgets with benchmarks. Cancel obsolete jobs. Reduce rendering detail first. If the simulation cannot proceed within limits, pause with an explanation and preserve the experiment.
- Keep physical inputs separate from lighting, exposure, depth of field, shutter and grading. Defer artistic overrides that change the underlying motion.

Use a controlled laboratory and a cinematic view of the same phenomenon. Start with measured experiments and live TypeScript playback. The [Monsoon plan](creations/001-monsoon.md#single-drop-realism) defines the first cases. Defer a separate offline solver and general simulation cache until a measured shortcoming justifies them.

## Renderer and sound

Start with Three.js WebGPURenderer and TSL materials. Before relying on WebGPU, check which backend actually runs in the interactive browser and the capture browser. Record the backend, resolution and frame times for a representative test on the development machine. Test WebGL 2 fallback separately before promising compatibility.

Use physical interactions where viewers can see or hear the result. For rain, simulate close impacts on stone and water, use particles at middle distances and approximate distant rainfall with atmospheric shading. Check that changes in detail stay unobtrusive as the camera moves.

Use Web Audio for spatial sound timed to scene events in the later sound milestone. Evaluate isolated drops on mute.

## Quality targets

The first three profiles are settings of the adaptive preview. These are provisional goals. Use [studio observations](../apps/studio/README.md#checks) as a baseline and remeasure each new effect. A headless fallback run and an interactive GPU session answer different questions.

| Profile | Use | Resolution | Timing |
| --- | --- | --- | --- |
| Performance | Constrained devices | 540p | 30 fps |
| Interactive | Development laptop, Intel Iris Xe and 16 GB RAM | 720p | 30 fps |
| High | Capable devices | 1080p | 30 fps where supported |
| Cinematic | Later offline rendering | 1080p or 4K | No real-time requirement |

After scene approval, benchmark a short local export before a full render. The proposed movie delivery rate is 24 fps. Future tooling may assemble Playwright captures with FFmpeg. Verify duration, frame rate, dimensions and sound. Keep inputs portable for other hardware.

## Reproduction and review

Review the live simulation first. The free camera stays responsive while the simulation is paused. Jumping to a camera preset changes the viewpoint without restarting the weather. Leave the cinematic timeline, camera choreography and movie exports for after scene approval.

Save the seed, preset, camera, scene revision and review timestamps. Support playback, seeking and single-frame inspection. Follow the [timeline decision](adr/0002-repeatable-events.md) for effects that accumulate over time.

In 01D, save and reopen a versioned local JSON experiment with the seed, model version, independent physical inputs, initial conditions, environment, materials, camera pose and optical settings, scene time, step, playback speed and quality profile. Recompute derived values. Preserve the active experiment if input is incompatible or exceeds limits. Record timed weather changes for shower replay later. Start comparison with matched stills. Benchmark simultaneous views before adding them.

Use the [four review checks](adr/0004-review-physical-and-visual-evidence.md). Keep the viewer uncluttered by default. Add measurements to an optional inspector as the model exposes them. A velocity vector, center-of-mass path, volume balance or cross-section should identify the quantity and units. Only display pressure or curvature fields when the model supplies meaningful values.

For each phenomenon, keep a short research note with real-world references, relevant physics, chosen rendering techniques and visible or audible acceptance criteria. During review, record before-and-after comparisons, performance measurements and what to carry forward. Link to large captures from the notes.

## Storage

Track code, shaders, scene definitions, presets, research, documentation and small optimized assets in Git. Keep generated frames, caches and full-resolution movies outside Git in local or external storage. Only selected web assets belong in a gallery build.
