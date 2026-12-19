# Vismaya decision log

The [Monsoon roadmap](../creations/001-monsoon.md#single-drop-realism) describes what to build. These records explain which constraints should survive changes to implementation.

| Record | Decision |
| --- | --- |
| [0001](0001-shared-scene.md) | Preview and cinematic export share a scene. |
| [0002](0002-repeatable-events.md) | The same seed and conditions reproduce events at the same scene time across playback speeds. |
| [0003](0003-model-physical-events-in-typescript.md) | Use local TypeScript models for the single-drop phase. Revisit heavier computation only if measurements justify it. |
| [0004](0004-review-physical-and-visual-evidence.md) | Review browser behavior, physical evidence, visual quality and performance independently. |

## Monsoon decisions of 19 December 2026

The numbers below refer to the 52 design questions agreed for [Phase 01](https://github.com/VedankNaik/vismaya/issues/1). The scope column distinguishes immediate work from longer-term goals. In particular, Q24–Q28 narrow the technology choices considered in Q12–Q14.

| Questions | Agreement and scope | Details |
| --- | --- | --- |
| Q1–Q4 | Begin with a drip, then add rain entering at speed. Use scientific evidence for macro motion. Let impact conditions determine splash and recoil. | [Experiments](../creations/001-monsoon.md#experiments) |
| Q5–Q6 | Establish isolated-drop fidelity before scaling to showers. Keep the laptop responsive and require visual approval. | [Inspection and approval](../creations/001-monsoon.md#inspection-and-approval) |
| Q7–Q11 | Follow water from formation through redistribution. Use SI units, terracotta, laterite and fresh water. Start with drag, track volume and revisit coupled airflow if needed. | [Physical models](../technical-plan.md#physical-models) |
| Q12–Q14 | Keep reference computation, cached playback and other solver technologies as future options. Validate quantitatively from the first experiment. | [Model decision](0003-model-physical-events-in-typescript.md) |
| Q15–Q18 | Pair a controlled laboratory with a cinematic setting. Allow natural detachment and prescribed releases. Start with A–E and defer deep water and runoff. | [Experiment scope](../creations/001-monsoon.md#experiments) |
| Q19–Q23 | Keep work portable and cancellable. Preserve events across quality levels. Add inspection tools as data becomes available. Apply these principles to future phenomena. | [Technical plan](../technical-plan.md) |
| Q24–Q29 | Deliver inspectable increments with analytical models, bounded computation, TypeScript, Three.js and TSL. Benchmark before changing the stack. | [Implementation constraints](0003-model-physical-events-in-typescript.md) |
| Q30–Q32 | Expose physical inputs with units, show derived values and distinguish Natural and Experimental ranges. | [Parameter controls](../technical-plan.md#physical-models) |
| Q33–Q36 | Separate fine stepping, playback speed, cameras and optics. Defer overrides that change physical behavior. | [Inspection controls](../creations/001-monsoon.md#inspection-and-approval) |
| Q37–Q38 | Save versioned local experiments. Compare matched captures first and benchmark simultaneous views later. | [Reproduction](../technical-plan.md#reproduction-and-review) |
| Q39–Q41 | Compare high-speed references and inspect artifacts at close and macro scales. Review environment-scale behavior during rainfall. | [Visual checks](../creations/001-monsoon.md#inspection-and-approval) |
| Q42–Q43 | Report errors, uncertainty, supported ranges and model limitations against provisional targets. | [Measurement protocol](../../research/monsoon/single-drop.md#measurement-and-approval-record) |
| Q44–Q45 | Measure each quality profile and prioritize stability over detail. | [Performance targets](../technical-plan.md#quality-targets) |
| Q46–Q48 | Review four independent results, obtain creator approval and deliver 01A–01D before showers. | [Review decision](0004-review-physical-and-visual-evidence.md) |
| Q49–Q52 | Preserve the prototype, revise the roadmap, distinguish proxy evidence from validation and maintain one glossary and decision log. | [Model validity](../../GLOSSARY.md#experiments-and-evidence) and [milestones](../creations/001-monsoon.md#single-drop-realism) |
