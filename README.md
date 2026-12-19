# Vismaya

Vismaya is a growing collection of photorealistic, procedurally generated 3D experiences. The first collection explores natural phenomena, one scene at a time.

The first goal is a playable rain playground. Review the scene interactively before directing or rendering a film. Over time, visitors will be able to **Explore** a setting, **Experiment** with conditions, **Generate** their own variations and **Watch** a finished shot.

## Creative direction

Lead with wonder and a sense of being there. Give curious visitors room to discover how a phenomenon works through exploration. Keep the fullscreen view uncluttered, with restrained typography, subtle transitions and controls that adapt to the scene's light and atmosphere.

Draw on places in India, elsewhere in the world and imagined landscapes. Give each setting a coherent sense of place through its geography, materials and signs of local life.

Aim for cinematic realism grounded in real-world physics. Allow approximations when they preserve what the viewer sees and hears. Where sound belongs in a scene, design spatial audio alongside the image. A drop hitting stone should sound different from one landing in a puddle.

Generate geometry, materials, textures and sound procedurally where practical. Use external assets when they significantly improve realism.

Start each phenomenon in a small playground. Build an open-ended simulation that visitors can explore at their own pace. Once the scene works from multiple angles, a directed sequence can give it a story. Extract reusable parts as their value becomes clear.

See the [glossary](GLOSSARY.md) for how phenomena, scenes and variations relate. The [decision log](docs/adr/README.md) explains how preview and export share a scene, how to reproduce events and how to assess physical and visual evidence.

## [Vismaya 001 — Monsoon](docs/creations/001-monsoon.md)

The first rain after summer. Start with one falling drop, then follow what changes as a shower builds.

The [rain playground](docs/creations/001-monsoon.md#first-playable-rain-playground) pairs weathered stone with a shallow puddle. Compare the two impacts on mute. The [single-drop research](research/monsoon/single-drop.md) connects high-speed observations to the next experiments in deformation, recoil and ripples. Once those details hold up at close range, expand into a Konkan courtyard with adjustable daylight.

## How to review a scene

1. Explore the live preview with a free camera. Pause or slow the simulation to inspect an interaction.
2. Save the random seed, conditions, camera pose and time so each revision can reproduce the same moment.
3. Compare a few matching stills when useful. Check motion in the live preview.
4. After scene approval, plan the film. Test a short segment at delivery resolution for timing, flicker and export cost before rendering the full shot.

## Status

The [local studio prototype](apps/studio/README.md) shows a repeatable fall, wet stone and a ripple in reflected daylight. The next [single-drop milestones](docs/creations/001-monsoon.md#single-drop-realism) cover inspection, formation, surface interaction and validation before showers. The [technical plan](docs/technical-plan.md) describes the TypeScript implementation constraints and provisional performance targets.
