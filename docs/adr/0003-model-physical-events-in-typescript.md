# Model physical events in TypeScript

Accepted 19 December 2026

The first Monsoon prototype makes contact repeatable. Its fixed sphere and disappearing bead leave deformation and recoil unexplained. The next step must make these motions inspectable on the development laptop while keeping the scene responsive.

## Decision

Use real dimensions and SI units. Start with analytical equations, then use bounded numerical integration or experimentally calibrated approximations where the equations leave visible gaps. Keep independent inputs distinct from derived quantities. Account for transferred water through formation, deposition, absorption, breakup and subsequent contacts.

For this phase, run one local TypeScript model with Three.js, TSL and optional Web Workers. Keep the model near Monsoon until another scene needs it. Reuse the [same scene](0001-shared-scene.md) at every quality level. Use the [same event timeline](0002-repeatable-events.md) when stepping, replaying, seeking and changing cameras. Rendering detail can vary. Contact and the physical outcome must remain consistent.

## Consequences

Constrain computation, memory and secondary particle counts. Cancel stale work, preserve the active experiment and disclose any reduced detail. Scale the camera for inspection. Keep optics and grading independent of physical inputs.

Experimental measurements and analytical solutions provide the initial references. Reconsider an offline reference solver or cached simulation playback only after a documented accuracy or performance gap remains. Any future solver needs matching event times, positions, outcomes and water distribution within declared tolerances. A native toolchain, paid compute and external services are outside the current phase.
