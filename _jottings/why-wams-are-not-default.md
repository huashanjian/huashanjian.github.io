---
title: "Why World Action Models Have Not Yet Become the Default in Embodied AI"
date: 2026-08-05
description: "What world action models (WAMs) have demonstrated, which core claims remain unisolated, and why current robotics benchmarks miss long-horizon consequences."
track: research
questions: [q1, q3]
preview:
  kind: excerpt
  ref: "Dissecting what world action models (WAMs) have demonstrated versus what remains unverified under controlled budgets, and why benchmarks rarely test long-horizon physical consequences."
og_image: /assets/images/og/why-wams-are-not-default.png
---

In February 2026, DreamZero placed the World Action Model (WAM) at the center of embodied AI. Conventional vision-language-action (VLA) models generate actions directly from current observations and language instructions. DreamZero builds on a video generation backbone to predict future world states and robot actions jointly. Under this formulation, a robot moves past pure action imitation from demonstrations, forming a representation of how the world will evolve before deciding how to act.

The premise is compelling. A robot operating in the physical world ought to understand what its actions will cause. DreamZero's reported numbers also stood out: after post-training on roughly 500 human videos without action labels, the model transferred zero-shot to real robots, posted clear gains on the authors' out-of-distribution tests, and ran inference at roughly 7 Hz [\[1\]][1].

WAM papers proliferated quickly after that. Fast-WAM, Being-H0.7, LaWAM, and OA-WAM each pushed the paradigm forward along separate axes: inference latency, latent representations, and object-level state. Interest in WAMs has not faded.

Yet WAMs have not displaced VLAs as the default architecture for embodied AI, despite what early headlines implied. Follow-up papers keep the WAM name while rewriting the most distinctive element of the original blueprint: dropping video generation at inference, switching to latent subgoals, restricting future information to training, or factoring full frames into trackable object states.

That shift points to a sharper question than whether WAM hype has cooled:

> What capabilities have WAMs already demonstrated, and which core claims have yet to be verified in isolation?

## What a WAM Adds Beyond a VLA

Shifting definitions create the biggest source of confusion in WAM discussions.

If any robot model that anticipates action outcomes, captures temporal change, or relies on video pretraining qualifies as a WAM, almost every capable VLA falls under the same umbrella. A VLA generates no explicit future frames, yet its hidden states can still encode object motion, task progress, and action consequences. Defined that broadly, the WAM hypothesis becomes nearly unfalsifiable and stops naming a distinct architectural route.

This essay examines a stronger, testable formulation: a model embeds action-conditioned future-state prediction inside policy learning, and that future representation participates directly in action generation. The original pixel WAM goes one step further, explicitly generating or inferring future visual states at inference time before producing actions.

This strong form stacks four sequential claims:

1. Predicting the future teaches physical dynamics.
2. Learned dynamics improve action representations.
3. Those gains stem from future modeling itself, separate from stronger video pretraining, larger datasets, or bigger models.
4. Explicitly generating the future at inference outperforms direct action output, or proves indispensable on specific classes of tasks.

DreamZero demonstrated that the complete system works. A working system, however, leaves each individual link unverified. Whether WAMs become the default architecture hinges on whether all four claims hold under controlled comparisons, and whether the payoff justifies the added training cost, inference latency, and deployment complexity.

DreamZero's clearest contribution is showing that the spatiotemporal priors of a video generation model can be converted into a robot policy. By jointly predicting future visual states and actions alongside inverse dynamics, the model learns from human videos that contain no robot action labels. Its results show that internet video and egocentric human footage can contribute directly to robot action learning beyond visual pretraining [\[1\]][1].

That is substantive progress. It widens the data pool available to robotics and establishes future prediction as a productive supervision signal for action learning.

Even so, DreamZero compares complete systems. Video backbone, pretraining corpus, training objective, data mixture, and action generation all vary at once. As a result, the final gains cannot be isolated to imagining the future at inference time. Stronger performance may arise from video pretraining, denser supervision under joint training, or overall scaling of model size and data.

That distinction matters. Demonstrating that a system with future modeling can complete tasks only clears the first bar. The decisive question sits deeper:

> Under identical data, backbones, training budgets, and inference budgets, how much additional control capability does explicit future modeling add?

If future prediction improves representations primarily during training and can be discarded at deployment, WAMs still contribute a valuable training recipe, while giving up their claim to a standalone inference paradigm. Strong-form WAMs establish independent standing only when full future generation cannot be removed without forfeiting capabilities that competing methods lack in long-horizon planning, counterfactual comparison, or failure anticipation.

## From a Future Video to a Correct Action

The first hazard in WAM design is treating future video as a proxy for control capability.

Video prediction supplies far denser supervision than a single action label. The model must track object motion, task progression, and how the current action alters the scene. Those cues can assist control. At the same time, a video model spends capacity explaining variation irrelevant to task success: lighting, shadows, camera shake, background texture, and robot appearance.

Control depends on a narrower set of physical variables that rarely read cleanly off RGB pixels. Whether the gripper has made contact, whether friction suffices, whether a grasp is stable, whether an object is beginning to slip, and whether the current trajectory remains recoverable may correspond to tiny visual shifts, or fall outside vision altogether.

Consider picking up a cup. A model can synthesize a smooth, coherent future video in which the cup rises cleanly off the table with intact geometry from start to finish. Actual task success depends on when the fingers close, where contact lands, and whether grip force holds steady. Rendering pixels of a lifted cup falls short of mastering the physical control loop that lifts it.

Video prediction quality and action success rate therefore diverge. To validate future video as the right intermediate representation, WAMs must show that better video prediction reliably converts into stronger control, and that this link survives in contact-rich, partially observable, and out-of-distribution settings.

The second hazard comes from the data itself.

Robot demonstrations are far from randomized experiments. Human operators deliberately avoid dangerous, futile, or nonsensical movements. At any given state, a dataset typically records only the single action an expert chose, leaving unseen what alternative actions would have caused. Successful trajectories are plentiful; failure boundaries, recovery maneuvers, and counterfactual neighbors are rare.

Consequently, a model readily learns what an expert usually does in a given state, while missing how the world responds when the action changes. The first suffices to continue a demonstration trajectory; only the second supplies the action-conditioned dynamics required for planning.

A concrete example separates the two. A robot observes a half-open drawer and watches demonstrators pull it further open. After enough examples, the model accurately predicts the drawer opening all the way. Yet it remains blind to what would happen if the arm pushed sideways, pulled harder, or let go suddenly: whether the drawer would jam, break, or spring back. Because the dataset never sampled those interventions, high-fidelity video prediction cannot manufacture trustworthy counterfactuals on its own.

The data bottleneck for WAMs therefore extends well beyond raw volume. These models require failed attempts, recovery trajectories, active exploration, distinct actions sampled around the same state, and interactive experience that exposes model uncertainty. Standard expert demonstrations teach a model to extend a plausible trajectory; they rarely identify an interventional model reliable enough for planning.

## The Disappearing Future at Inference Time

Fast-WAM presents the sharpest challenge so far to the original WAM design. Bypassing confounded comparisons across systems with mismatched scale and data, the authors separate training-time video modeling from test-time future generation.

When the authors retain joint video-action modeling during training and strip out explicit future generation at inference, the policy preserves competitive control performance. Removing training-time video modeling causes a far steeper drop. The authors conclude that most of a WAM's gains originate from joint video modeling during training, with little added by generating future frames at test time [\[2\]][2].

That result does not rule out explicit imagination across all tasks. Fast-WAM's conclusion stays scoped to its model family, task suite, and evaluation protocol. In tasks that demand weighing multiple long-term outcomes, navigating irreversible hazards, or maintaining partially observable state, test-time future rollouts may still prove valuable.

Yet the result reverses the burden of proof. Original WAMs can no longer treat generating the future before outputting an action as an assumed necessity. Proponents now need to demonstrate what concrete capability disappears when that step is cut. Whenever training-time future supervision already captures most of the benefit, direct action output at deployment wins on practicality: lower latency and cleaner integration into existing control stacks.

Under that shift, WAMs function less as an inference architecture and more as a representation-learning method. Future prediction stays active during training to shape internal state, leaving every real-time control step free of rendering watchable video.

Fast-WAM is hardly an outlier. Several follow-up works compress the future representation along distinct directions.

Being-H0.7 lets the model read future observations during training and compresses them into a set of latent queries, jointly learning actions and future-aware latent representations. At inference time, the branch reading future observations is removed, and the policy predicts actions directly from current inputs. The authors report that this training-time future-aware latent reasoning improves control performance without adding inference overhead [\[3\]][3].

LaWAM goes further by predicting compact latent visual subgoals in place of full pixel videos. The paper reports an end-to-end latency of roughly 187 ms, about a 24x reduction compared with the pixel-based WAM it benchmarks against, while matching or improving task performance [\[4\]][4]. Speed is only half the story. LaWAM sharpens a deeper architectural question: if control needs only task-relevant future state, why spend heavy compute reconstructing every pixel?

OA-WAM targets object entanglement in full-frame video tokens, which blend object identity, position, appearance, and background into one undifferentiated stream. Using object slots and persistent address vectors, OA-WAM tracks the same object across time and separates who an object is from its current state. The authors report stronger stability across appearance changes, background shifts, and spatial perturbations [\[5\]][5].

Together, these three lines converge on one conclusion: future information remains valuable, yet it need not live in full-frame video, nor must it be synthesized explicitly at inference time.

That trajectory marks maturation for world models, far from failure. Research is pivoting from asking whether a model can synthesize future frames to asking what kind of future state control genuinely needs. Object identity, 3D spatial relations, contact state, task progress, uncertainty, and recoverability may sit far closer to the world representation a robot requires than pixel-level reconstruction.

## When VLAs Predict the Future Too

Casting WAMs and VLAs as a clash between models that understand the world and models that do not distorts the real design space.

A VLA exposes a more direct interface: current observations, language, and history go in, and actions come out. Direct action output, however, implies nothing about an absence of internal dynamics. A VLA can incorporate video pretraining, future feature prediction, object-state supervision, task-progress estimation, latent dynamics, value estimation, and contact prediction. Without rendering a single future frame, it can still learn temporal structure that improves control.

The real rival to a full WAM is therefore a hybrid VLA that absorbs future-modeling objectives, far from a purely reactive policy blind to physics. Such a hybrid preserves the low latency of direct action generation while exploiting future supervision during training. If it captures most of a WAM's upside at lower cost, full pixel WAMs will struggle to become the default.

A robustness study comparing WAMs and VLAs highlights this overlap. WAMs demonstrate strong resilience under a variety of visual and physical perturbations, yet VLAs trained on large, diverse datasets with composite training objectives achieve comparable performance on several tasks, with hybrid approaches often falling between the two [\[6\]][6].

That study neither proves that VLAs have solved world modeling nor reduces WAM gains purely to data. It exposes the attribution problem: architecture, data scale, pretraining, and training objectives routinely shift together. Comparing final success rates alone cannot tell us which ingredient drove the gain.

## The Limits of Successful Demonstrations

A WAM asks data to teach three separate things at once: how the world evolves, how actions induce change, and how to turn anticipated change into executable actions. Those three requirements call for very different data distributions.

Internet video spans diverse scenes, object motions, and human behavior, yet typically lacks robot actions, joint states, forces, and tactile readings. Robot demonstrations provide action labels, yet remain small in scale, narrow in task coverage, and concentrated tightly around successful execution. Simulation enables systematic sampling of varied actions and failure modes, yet carries visual, contact, and dynamics domain gaps. Autonomous exploration on physical robots sits closest to the target problem, yet brings high operational cost, hardware wear, and safety risk.

Published literature still lacks a stable data recipe that predicts which data source drives which capability gain. Five basic questions remain open:

- How should human video, robot demonstrations, simulation, and autonomous interaction be weighted?
- What distinct roles do success, failure, recovery, and exploration trajectories play?
- How should dense coverage within a single task be balanced against cross-task diversity?
- Which regularities transfer across embodiments, and which differences cause negative transfer?
- Should data value be measured by visual diversity, action coverage, or counterfactual information content?

These open data questions feed straight back into architectural evaluation. When two models train on different corpora, differences in data coverage easily masquerade as differences between WAM mechanisms and VLA baselines. Conversely, when training sets contain almost no counterfactuals or recovery trajectories, weak planning scores cannot rule out the planning potential of world models. Until data recipes stabilize, WAM-versus-VLA comparisons will keep mistaking data advantages for architectural wins, and data gaps for architectural failure.

## Benchmarks That Miss Long-Horizon Consequences

The real case for WAMs rests on winning decisively where anticipating consequences is unavoidable, far beyond adding a few percentage points on short routine tasks.

Many robotics benchmarks run over short horizons from controlled initial states with limited environmental change. Policies can observe the real scene continuously and correct course online, while mistakes seldom cause irreversible failure. On benchmarks built like that, a strong reactive policy already has everything it needs to succeed, leaving explicit future prediction little room to differentiate itself.

Benchmarks capable of separating paradigms need a different set of conditions:

- Two actions look similar in the short term while producing sharply different long-term consequences.
- Mistakes trigger irreversible failure.
- The policy must compare multiple counterfactuals before committing to an action.
- The environment contains dynamic agents and external disturbances.
- Test time introduces action combinations never directly covered in training.
- The model must estimate uncertainty, diagnose failures, and execute recoveries.

Video generation quality cannot substitute for control evaluation either. Natural-looking frames guarantee neither faithful action conditioning nor dependable policy execution. WorldArena divides world model evaluation into perception, data generation, policy evaluation, and action planning, exposing a clear gap between perception scores and downstream functional performance [\[7\]][7]. Ranking world models by visual fidelity misses the point; they have to be judged on whether they support decisions.

Closed-loop robot evaluation is expensive and slow, and remains sensitive to hardware error, calibration drift, scene resets, and actuator state. Even so, as long as benchmarks leave untouched the capabilities WAMs claim to provide, accumulating more short-horizon success rates will never settle the debate.

## Control Systems Beyond 7 Hz

Robotic systems run across multiple timescales simultaneously. High-level task planning may update every few seconds, skill selection operates at an intermediate rate, and contact control, balance, and rapid disturbance rejection require much higher-frequency closed loops. Asking one large video model to span every tier forces long-horizon prediction and low-latency control into direct conflict.

DreamZero's reported 7 Hz inference rate brings this model class into the real-time policy discussion, yet 7 Hz cannot cover every control layer on its own. Deployed robots still need higher-frequency low-level controllers for contact, stability, and safety constraints. The longer an explicit video rollout takes to synthesize, the staler the underlying observation becomes by the time generation completes.

A layered system aligns much more naturally with physical control: a low-frequency world planner compares long-term consequences when needed, a mid-level module selects skills or subgoals, and a high-frequency reactive policy continuously corrects against live observations. The world model stays quiet during routine cycles, intervening only when local feedback cannot foresee an action's consequences.

Within such a hierarchy, the world model remains vital while stepping back from the role of a monolithic foundation model into a planning component with clear invocation conditions. Engineering teams consistently prefer systems that are easier to debug, easier to verify, and compatible with existing data pipelines and control infrastructure. WAMs must show gains large enough to pay for stack migration, compute overhead, latency budgets, and fault-isolation costs.

## Same Data, Same Budget

An informative experiment holds data, video pretraining, model scale, action representation, training compute, inference latency, and deployment hardware fixed, varying only the future-modeling mechanism.

At minimum, five systems belong in the comparison:

1. A direct-action VLA.
2. A VLA with auxiliary future-feature supervision.
3. A world model predicting latent or object-level future states.
4. A WAM that explicitly generates future video at inference time.
5. A hierarchical system combining a low-frequency world planner with a high-frequency reactive policy.

Average success rates on routine short tasks will not distinguish these five systems. Evaluation has to cover long-horizon consequences, counterfactual actions, irreversible failures, dynamic disturbances, out-of-distribution combinations, uncertainty estimation, and failure recovery.

Results should report four relationships side by side: how capability scales with data volume, how capability scales with training compute, how capability trades off against inference latency, and how much performance holds up as distribution shift widens.

{% include instrument.html id="wam-tradeoff" %}

If an explicit future-video WAM leads consistently under matched budgets, especially on long-horizon and high-risk tasks where competing methods fail, it proves its standalone worth. If training-time future supervision or a latent world model matches that capability at lower deployment cost, what wins is the principle of world modeling, leaving the original pixel-WAM implementation behind.

## How WAMs May Endure in Another Form

Research has neither disproved the value of world models nor lost interest in them. The real obstacle is that the original WAM design bundled four unverified claims into one architecture: that future video captures the state control requires, that demonstration data suffices to learn causal action consequences, that system gains originate from future modeling itself, and that explicit future generation at inference time cannot be removed.

Available evidence supports a narrower, firmer conclusion: future information genuinely helps robot learning. It supplies denser training supervision, helps models capture temporal change, and strengthens out-of-distribution control. What remains open is how future state should be represented, whether explicit inference-time synthesis is warranted, and where that component belongs inside a unified policy or a layered stack.

Judging from the common direction of Fast-WAM, Being-H0.7, LaWAM, and OA-WAM, the pieces most likely to endure are compact latent or object-level states, training-time future supervision, and counterfactual planning invoked on demand, supplanting per-step full-frame video synthesis. VLAs handle semantic grounding and action generation, high-frequency policies handle real-time correction, and world models take over when a decision requires anticipating consequences ahead of execution.

The lasting contribution of WAMs may lie in forcing robot learning to confront a distinction long obscured by behavior cloning: an action that looks like what an expert would do and an action that actually drives the physical world toward the right outcome are two different things.

That question will outlive any acronym. Even if the strongest future robotic systems drop the WAM label altogether, they will still have to answer it.

## References

1. [World Action Models are Zero-shot Policies][1] (arXiv:2602.15922)
2. [Fast-WAM: Do World Action Models Need Test-time Future Imagination?][2] (arXiv:2603.16666)
3. [Being-H0.7: A Latent World-Action Model from Egocentric Videos][3] (arXiv:2605.00078)
4. [LaWAM: Latent World Action Models for Efficient Dynamics][4] (arXiv:2606.15768)
5. [OA-WAM: Object Addressable World Action Model][5] (arXiv:2605.23596)
6. [Do World Action Models Generalize Better than VLAs? A Robustness Study][6] (arXiv:2603.22078)
7. [WorldArena: A Unified Benchmark for Embodied World Models][7] (arXiv:2602.08971)

[1]: https://arxiv.org/abs/2602.15922 "World Action Models are Zero-shot Policies"
[2]: https://arxiv.org/abs/2603.16666 "Fast-WAM: Do World Action Models Need Test-time Future Imagination?"
[3]: https://arxiv.org/abs/2605.00078 "Being-H0.7: A Latent World-Action Model from Egocentric Videos"
[4]: https://arxiv.org/abs/2606.15768 "LaWAM: Latent World Action Models for Efficient Dynamics"
[5]: https://arxiv.org/abs/2605.23596 "OA-WAM: Object Addressable World Action Model"
[6]: https://arxiv.org/abs/2603.22078 "Do World Action Models Generalize Better than VLAs? A Robustness Study"
[7]: https://arxiv.org/abs/2602.08971 "WorldArena: A Unified Benchmark for Embodied World Models"
