---
title: "Embodied AI in 2026 and the Outlook for 2027"
date: 2026-12-26
description: "Thirty theses on what changed in embodied AI during 2026, where current robotics approaches fall short, unit economics, US-China differences, and seven predictions for 2027."
track: research
questions: [q3, q4]
og_image: /assets/images/og/embodied-ai-2026-outlook-2027.png
preview:
  kind: excerpt
  ref: "In 2026, general-purpose AI and robot learning lowered the cost of getting a robot to try an unfamiliar task once. In 2027, the advantage shifts to teams that can deliver reliability at low cost, recover from rare failures, automate quality checks, and transfer gains across customer sites."
---

## TL;DR

In 2026, advances in both general-purpose AI and robot learning began to bring down the cost of getting a robot to perform an unfamiliar task for the first time. In 2027, the gap between what robots can do and what companies can profitably deploy at scale is likely to widen. The advantage will go to teams that can deliver reliable performance at low cost, recover from rare failures, automate quality checks, and carry those gains from one customer site to the next.

## I. What changed in 2026

**1.** One of the more frustrating things about working with robots over the past two years has been watching a model recognize every object on a workbench and still get stuck the moment one of them tips over. Sometimes all it takes is a small change in camera angle. Models have struggled to reason about spatial relationships and anticipate the physical consequences of their actions.

Multimodal foundation models such as GPT-6 Astra made substantial progress on visual understanding and spatial reasoning in 2026. Late in the year, OpenAI introduced GPT-Ada through its Voyager program, showing that a general-purpose frontier model could decide when to take another look, rehearse a movement in simulation, and recover from a mistake on a real robot.

While retrieving a freshly printed vase from a 3D printer, GPT-Ada noticed that the vase was tilted. It raised the robot’s free arm to get a side view through the wrist camera, then used that view to guide the other arm as it straightened the vase.

In related experiments, OpenAI showed that AI models could automatically build approximate simulations of real workspaces and that GPT-Ada could practice movements in simulation between attempts on physical hardware.

General-purpose models are beginning to make decisions that matter in the middle of a physical task. Where should I look next? What should I try? What went wrong, and what should I do differently?

**2.** Models built specifically for robotics also made substantial progress on long-horizon tasks and cross-embodiment transfer. Reasoning is starting to pay off in real-world manipulation.

Many earlier vision-language-action models (VLAs) could reliably execute a familiar sequence of actions lasting a few dozen seconds, only to struggle when moved to a different environment or robot.

Physical Intelligence (PI) initialized π₁ from a text-only language model and pretrained it jointly on visual understanding, video prediction, and robot actions.

PI measures task duration by how long an expert teleoperator takes to complete the task on the same robot. It then estimates the task duration at which a model completes, on average, half the required steps. By this measure, the physical task horizon grew from 39 seconds for π₀.₇ to just under seven minutes for π₁.

In ablation studies, removing reasoning reduced both average task progress and the number of tasks completed per hour. With reasoning enabled, π₁ also averaged over 90% task progress on a set of relatively simple tasks across two robot platforms it had never encountered during training.

**3.** Robot learning is moving beyond imitation learning from teleoperated demonstrations alone. Increasingly, what the model gets wrong determines what data teams collect next.

Errors compound over long sequences of actions. There is a limit to how far hiring more operators to record routine demonstrations can take a policy toward industrial levels of reliability.

This year, robotics teams expanded their pretraining datasets with various combinations of video from the web, first-person footage of people working with their hands, trajectories collected with handheld UMI grippers, physics-based simulations, and action data from a wide range of real robots.

The line between pretraining and post-training is also beginning to blur as teams learn from imperfect demonstrations, episodes in which a human intervened to get a robot unstuck, and the robot’s own autonomous rollouts.

Until robots can reset their environments, evaluate outcomes, and explore safely with little human assistance, real-world reinforcement learning (RL) is unlikely to eliminate the need for teleoperation.

The industry may well end up buying more hours of targeted demonstrations each year, even as teleoperated data accounts for a shrinking share of the overall training mix.

**4.** Both locomotion and control architectures matured considerably this year. Stable walking, fluid movement, and several minutes of continuous operation are becoming standard fare among leading humanoid developers.

Much of the industry has converged on a division of labor across timescales. A relatively slow planner determines what to do next, a faster onboard policy turns visual feedback into actions, and low-level controllers maintain balance and respond to contact forces.

Figure’s Helix 02 generates whole-body joint targets at 200 Hz, with a 1 kHz controller handling balance and contact. Figure demonstrated four minutes of continuous whole-body manipulation using only onboard sensors, with no human intervention.

π₁ achieves a similar separation of timescales within a single model. It reasons about the task and the movements required to complete it at different frequencies, while generating actions asynchronously. The robot can keep moving as the model updates its plan.

**5.** For many early video world models, the illusion of physical realism began to break down as soon as the action changed. Objects would follow implausible trajectories, or the geometry of the scene would shift from one frame to the next.

Researchers are tackling these limitations by conditioning predictions explicitly on actions, enforcing 3D geometric constraints, and learning dynamics in latent space.

Three applications are emerging in robotics. Teams are using world models to evaluate candidate actions before executing them, build simulation environments, and generate robot actions in real time.

NVIDIA’s Cosmos 3 brings action-conditioned video prediction and inverse dynamics into a common model family, with support for jointly generating video and actions. World Labs uses 3D reconstruction to help build environments for physics simulators.

Another line of work, drawing on joint-embedding predictive architectures such as JEPA, models the effects of actions directly in a learned representation space. For offline RL, this makes it possible to roll out candidate action sequences without decoding every predicted state into pixels.

World action models (WAMs), meanwhile, jointly predict future observations and actions, putting them in direct competition with VLAs as real-time control policies.

## II. Where existing approaches fall short

**6.** Two approaches that attracted considerable interest over the past two years are becoming harder to build a defensible business around.

The first is a familiar shortcut to a working robot demo. Freeze an open-weight vision-language model (VLM) and train a lightweight action head on top of it, or fit a policy to teleoperated demonstrations collected in a single environment.

Policies trained on a tightly controlled setup can be remarkably sensitive to changes in lighting, camera placement, or the arrangement of objects on a table.

Meanwhile, models that learn vision and action jointly during pretraining are handling longer tasks and transferring more effectively across robots. General-purpose frontier models are learning to seek out better observations and recover from mistakes on the fly. Both developments make it harder to sustain a technical advantage with a relatively simple model integration or a carefully staged demonstration.

The second approach is the conventional robotics data factory. A large pool of teleoperators is worth considerably less if the operation cannot adapt what it collects as the model’s weaknesses change. The premium on undifferentiated data collection capacity is eroding.

**7.** The first substantial savings from bringing general-purpose AI into robotics will likely come from reducing the cost of developing new skills. Those savings should materialize well before robotics companies see much benefit from the ability of frontier labs to spread pretraining costs across industries.

Teams can already use general-purpose models to write control code, build rough simulations of real workspaces, and sift through failed rollouts to identify useful training examples. All three reduce the engineering time required to get a robot up and running on a new task.

One consequence of better general-purpose AI that robotics forecasts routinely overlook is that the competition gets better, too.

Conventional automation involves a great deal of software engineering, from programmable logic controller (PLC) programming and camera calibration to fixture design and production changeovers. AI will bring down the cost of that work as well. Manufacturers of specialized equipment, household appliances, and robots themselves will all be able to iterate faster.

Many estimates of the addressable market for general-purpose robots implicitly assume that the alternatives will remain about as capable and expensive as they are today.

Over the longer term, frontier labs can amortize their pretraining investments across software development, scientific research, chip design, and personal AI assistants. A robotics company has far fewer businesses over which to spread those costs.

Even if frontier labs keep most of the savings for themselves, they can still put considerable pressure on robotics specialists by pricing just below them or selling directly to their customers.

**8.** Coding agents owe much of their success in software engineering to three conditions that rarely hold in the physical world.

Experiments are cheap. Failed runs can be repeated in seconds. A sandbox can be restored to an earlier state.

A broken test tube stays broken. A damaged fixture has to be replaced. A production line has little room in its cycle time for repeated experimentation.

In robotics, coding agents will find some of their earliest uses in offline programming, generating test scenarios, and combining existing robot skills. Putting a coding agent directly in a high-frequency control loop, particularly during contact, is a much harder proposition.

**9.** A better view of the scene can sometimes make a robot worse at the job.

Moving a camera introduces calibration challenges. Repositioning an arm to get another look ties up that arm and adds time to the cycle. A robot carrying a load with both hands may neither arm to spare. Many existing policies also rely on fixed camera configurations and become less accurate when the viewpoint changes.

The practical question for active perception is whether the additional information saves enough failed attempts to justify the time and motion required to acquire it, without compromising the next grasp or risking damage to the equipment.

The same principle applies to physical exploration. A gentle tug on a drawer can tell a robot how freely it moves before the robot commits to pulling harder.

As foundation models improve and robots take a more active role in exploring their surroundings, evaluations will need to pay closer attention to recovery over long tasks, robustness to disturbances, and the wear and damage incurred along the way.

**10.** A robot can afford to spend a second planning a grasp. It can’t afford to spend a second reacting when the object starts to slip.

Slow reasoning can guide much faster behavior through high-level planning. The challenge is responding quickly enough to changes in the physical interaction itself.

When a robot tightens a bottle cap, threads a wire, or seats a connector, slippage and abrupt changes in force can occur between consecutive camera frames.

The fast control loop needs sufficient bandwidth for force and tactile feedback. The planner can work with a lower-frequency summary of the robot’s state. Impedance control and passive mechanical compliance in the hand help the robot accommodate contact without sacrificing stability.

**11.** The near-term bottlenecks in real-world robot learning are shifting toward resets and contact dynamics.

Giving a robot the ability to run its own experiments should bring down the cost of collecting useful experience. But one collision can still put a workcell out of service until someone replaces a fixture.

For short tasks, manually resetting the workcell between trials can take several times as long as the trial itself.

Even a rough simulation reconstructed from a real workspace can rule out motions that would clearly lead to collisions or put a target out of reach. A simple physics simulator is a more dependable tool for that purpose than a video model asked to predict the fine details of contact.

Consider footage of a robot tightening a bottle cap. The same observed motion could result from a tighter grip on a slippery cap or a lighter grip on one with more friction. Recovering the underlying forces from video alone is often an underdetermined problem.

**12.** Onboard inference still has to fit within a robot’s power and thermal budget.

Automotive processors are already rated at hundreds of TOPS, with some exceeding 1,000. Humanoids and other mobile robots have considerably less room than a car for batteries and cooling hardware. Running a cloud-scale frontier model entirely onboard for closed-loop visual control at 20 Hz or higher remains impractical for most of these systems in the near term.

The criteria for evaluating onboard policies are changing accordingly.

Tokens per second tell a factory very little about how useful a robot will be. More consequential measures include how quickly the policy adapts to a new tool or material, how reliably it recovers from mistakes, the time between sensing and actuation, how bad that delay gets in the slowest control cycles, and how stable the robot remains during contact.

## III. The economics of deploying robots

**13.** Robot production scaled up faster than commercial deployments did this year.

Tesla began producing Optimus robots in Fremont. Unitree and AgiBot each shipped more than 5,000 humanoids in 2025. This year, AgiBot and other manufacturers moved beyond single-robot pilots to putting multiple robots to work on the same production line.

At the other end of the market, Hugging Face released Microduck, a $399 open-source yellow biped that does away with arms and dexterous hands altogether.

It is still too early to read growing shipment volumes as evidence that robots are about to replace human labor at scale.

In 2026, it became cheaper to get a robot to complete an unfamiliar task for the first time. Exhibitions, live performances, research, and consumer entertainment still account for much of the market, while a handful of commercial applications are beginning to move from pilots to fleet deployments.

There remains a considerable gap between getting a robot to do a job once and making money every time it does that job.

**14.** Building a vertically integrated robotics company can be even more capital-intensive than building a frontier AI company.

Frontier labs already have to keep expanding their computing infrastructure. Robotics companies also have to pay for tooling, ramp up production, improve manufacturing yields, integrate systems at customer sites, and maintain the machines they ship. All the while, they face much the same pressure to invest in compute as the frontier labs.

If robot hardware and high-level reasoning capabilities both become widely interchangeable, manufacturers will find themselves competing increasingly on price.

**15.** Industrial and household robotics face almost opposite economic problems.

In factories, running multiple shifts makes it relatively easy to keep a robot busy doing one job. The difficulty is getting it to do the next job without incurring much of the original engineering cost all over again.

Customers care about the total cost of ownership. Integration, maintenance, human intervention, and downtime all count toward the price a new system has to beat.

Dedicated machinery and conventional automation remain strong choices for high-volume production with predictable cycle times, as well as many semi-structured applications that require periodic changeovers.

The most attractive opportunities for learning-based robotics tend to share three characteristics. The task stays the same, the physical conditions vary from one cycle to the next, and it’s easy to tell whether the robot got it right.

Repetition helps amortize deployment costs. Physical variability gives learned policies an advantage over conventional automation. Straightforward verification keeps supervision costs down and makes it easier for a robot to learn from its own experience.

A robot may fold thousands of identical napkins a day. No two land in front of it quite the same way. The initial configuration, wrinkles, and points of contact vary with every attempt.

Robots also have a stronger economic case in facilities with limited floor space or prohibitively expensive retrofits. A few well-placed fixtures can simplify the manipulation problem considerably.

At home, there is always another chore to do, but households have little ability to schedule work in a way that keeps a robot busy throughout the day. There is also a limit to what consumers will pay to automate any one occasional chore.

Appliance manufacturers are already capturing some of the most valuable opportunities in household automation. All-in-one washer-dryers eliminate the need to transfer wet laundry between machines. Self-cleaning robot mop docks have largely eliminated the daily chore of washing mop pads by hand.

Many of the jobs left for a general-purpose home robot are fragmented, unusually tricky to automate, and individually worth relatively little to the consumer.

**16.** In the near term, some of the more promising products in household robotics will be relatively simple mechanisms built into appliances people already own, inexpensive single-purpose robots, and companion devices that can deliver much of their value without a costly pair of dexterous hands.

A fully automated kitchen needs frequent, recurring use to justify its price. A mobile robot that moves from room to room has a different route to making the economics work. It needs to perform enough different chores to spread the cost of the hardware and installation across all of them.

**17.** Two assumptions often lead teams astray when budgeting for a deployment or choosing hardware.

The first concerns what customers are willing to pay for. One of the immediate benefits of more capable robots is that factories can spend less on redesigning production lines and arranging the workspace to accommodate automation.

When it comes time to approve a substantial capital expenditure, however, customers want to know whether they can reduce staffing per shift, improve first-pass yield, increase throughput, or run a workcell unattended.

Shaving a few seconds off one operation is worth relatively little if it leaves the throughput of the entire line unchanged.

The second concerns hardware selection. If a single inexpensive camera can see everything it needs to from a fixed position, a second robot arm makes a very expensive camera mount.

**18.** A fleet can become steadily more autonomous without a corresponding decline in the cost of staffing its remote operations team.

Over time, human interventions are likely to fall into two increasingly distinct categories. General-purpose models will reduce many routine issues to a quick confirmation from an operator. The remaining exceptions will be rarer and considerably more time-consuming to resolve.

There is also the question of when those interventions occur.

A large share of household robots may come online just after dinner. A faulty over-the-air update could cause thousands of machines to encounter the same problem at roughly the same time.

When an entire fleet needs help at once, the average intervention rate tells you very little about how many operators you need on call. The cost of maintaining that capacity can make remote operations considerably more expensive than autonomy figures alone would suggest.

**19.** Selling more robots does not automatically give a company a data moat.

Footage of failed operations in a factory can reveal proprietary manufacturing processes. Customers make a careful distinction between allowing a vendor to reproduce a failure on-site, allowing raw data to leave the facility, and allowing the vendor to use what it learns to improve the product it sells to a competitor.

Even companies that own the entire hardware and software stack have limited room to exploit their deployment data without the latter two permissions.

Household robots face privacy constraints and rarely receive explicit feedback on every task. There is a subtler problem with the data as well.

Dissatisfied customers can simply put the robot away. The households most likely to give up on a robot may be precisely the ones where it has the most trouble.

The dashboard can then show a steadily improving success rate even as the fleet encounters a narrower and narrower slice of the real world.

## IV. Who captures the value, and why the US and China differ

**20.** Independent companies selling the robot’s “brain” are getting squeezed from both sides.

OpenAI and Google DeepMind are driving down the price of capabilities that once distinguished a robotics company’s high-level reasoning system. Hardware manufacturers such as Unitree are training foundation models of their own. Between the two sits a highly fragmented market for industrial automation, with requirements that vary considerably from one customer to the next.

An independent model provider pursuing loose integrations with a dozen hardware partners is unlikely to be a top engineering priority for any of them. Many such companies risk ending up as low-margin custom engineering shops.

In 2027, independent robotics teams are likely to gravitate toward three lines of business.

Owning the deployment. Pick a small number of valuable applications and take responsibility for the hardware, software, and performance in the field. Dyna is an example of a company developing broadly useful capabilities through repeated work on specific commercial problems. The objective is to turn what the team learns at one site into engineering work it can skip at the next.

Selling tools to robotics developers. Build software for scheduling experiments, automating acceptance tests, and reproducing failures that is more reliable and easier to maintain than the scripts customers write for themselves.

Supplying onboard control policies. Develop capabilities that are difficult for competitors to reproduce but straightforward for customers to integrate. An advantage here could come from adapting to new tasks with few demonstrations, keeping failure rates low, or transferring policies across robot platforms with little additional engineering.

An early indication of whether any of these businesses can sustain software-like gross margins will be how closely headcount in field engineering and maintenance tracks revenue growth.

**21.** Different parts of the robotics industry are likely to hold the most bargaining power in factories and in homes.

In industrial robotics, an influential position is available to the company that gives customers the flexibility to switch between models, handles commissioning and acceptance testing, and operates the service network that keeps the equipment running.

Established hardware manufacturers with mature supply chains and short development cycles can also move into robot skill development, policy distillation, and eventually training their own domain-specific foundation models.

In consumer robotics, the balance of power will depend on the relationship between hardware distribution and personal AI platforms.

An AI assistant that already knows a user’s preferences, retains a long history of interactions, and serves as the primary interface to their digital life has a natural opportunity to extend its reach into the physical world. If that happens, robot manufacturers could find themselves responsible for production and repairs while the platform controls much of the user experience and pricing.

Frontier model providers are also unlikely to give every robot manufacturer equal access to real-time control APIs, hardware-specific integration work, and joint deployments.

OpenAI’s search for partners for its real-time robotics API and DeepMind’s pilots with automakers suggest that the labs will initially favor a small number of manufacturers that can provide access to real operating environments and commit engineers to working alongside them. Getting selected for one of those partnerships could itself become a meaningful competitive advantage.

**22.** American and Chinese robotics companies are both building humanoids and VLAs. The price their robots have to beat is very different.

In the US, labor is expensive, and so is the engineering work required to install conventional automation. That leaves more room for premium software pricing and services billed by the outcome.

Investors have also been willing to fund longer development cycles, giving companies such as Physical Intelligence, Skild, and Dyna time to develop foundation models and work through the details of commercial deployment. Skild raised more than a billion dollars this year alone.

In China, a mature hardware supply chain and extensive manufacturing capacity allow companies to iterate quickly and keep component costs and selling prices low.

Chinese robotics startups face shorter investment horizons and less appetite among enterprise customers for recurring software subscriptions. But a more immediate challenge comes from the alternatives available to their customers.

Labor and conventional automation engineering already cost considerably less than they do in the US. Local integrators can also respond quickly when a factory needs to change a process. A general-purpose robot can be cheap to manufacture in China and still have a much harder time justifying its price on a Chinese factory floor.

That is one reason US software valuation frameworks travel poorly to the Chinese robotics market.

**23.** What does training your own model buy you?

A vertically integrated robotics company is already paying for tooling, manufacturing improvements, and field service. It also has to finance substantial investments in compute and real-world data collection.

An ablation study that swaps out the backbone while holding the training recipe fixed can answer a useful research question. It leaves a more consequential commercial question unanswered. Why not use the best general-purpose model available?

Here is a test worth running at the end of each year.

Give both approaches the same robot and the same engineering budget. Let the latest general-purpose model develop its own control tools, write and run code, experiment on the hardware, and learn from feedback.

How many hours of robot time does the in-house model save before the workcell passes acceptance testing? How much faster does the cell run? How often does something get damaged?

And how much of that advantage survives the move to the next customer site?

## V. Seven predictions for 2027

**24.** Coding agents and tool use will take on a meaningful share of the work many robotics teams once expected VLAs to handle.

General-purpose models will reduce the cost of writing software to bring a new site online, handle exceptions, and coordinate equipment. They will increasingly write code and call robot APIs to obtain another viewpoint, inspect the state of a task, and combine existing motion primitives.

On the factory floor, a clearer division of labor will emerge. Inexpensive specialized policies will handle routine operations. General-purpose models will take on much of the long tail of unexpected failures.

For a recurring operation, a team can pay for a frontier model to work out a procedure once, then encode it in a control routine or train a policy to reproduce it cheaply. Few high-volume workcells can justify the cost of having a frontier model reason through the entire procedure for every part that comes down the line.

The economics change considerably when the line stops.

A particular fault might occur only twice a year. Hiring an engineer to write a dedicated recovery procedure for it would make little economic sense. Yet across all the ways a workcell can fail, someone may still have to stand by for the entire shift.

Where it is safe to experiment, a general-purpose model could inspect the situation, write a short recovery routine, and call existing skills to get production moving again. The inference bill and the time spent waiting for the model may be a small price to pay if the factory can eliminate the need for a dedicated operator.

One of the first big payoffs from general-purpose AI in industrial robotics may come precisely when the production line stops.

**25.** As planning and programming get cheaper, reliable manipulation across a wide range of tasks may command a higher premium.

Better high-level reasoning expands the range of jobs a robot can attempt. That makes the ability to translate a broad range of intentions into dependable physical behavior increasingly valuable.

The fortunes of independent robotics companies will diverge sharply.

Companies that need to station engineers at every new customer site, lose money on each deployment, and struggle to secure renewals are likely to exit the market or be acquired by hardware manufacturers.

A small number of teams will retain substantial pricing power. They will be particularly strong at contact-rich manipulation, generalize well across tasks, and carry their engineering work from one customer to the next at relatively little additional cost.

Cross-embodiment transfer is one way to achieve that kind of reuse. It can also introduce modeling and integration costs that customers have little reason to pay for. What ultimately matters to the business is how much of its R&D can be put to work across different tasks and customers.

One question to watch in 2027 is whether hardware manufacturers can bypass independent model providers altogether. Can they pair a general-purpose agent with a lightweight onboard policy and turn a profit on each unit of work the robot completes?

**26.** The service life and unit-to-unit consistency of dexterous hands, force sensors, and tactile sensors could become some of the first hardware constraints on large-scale deployment.

The sooner robots master high-level reasoning and basic locomotion, the sooner they will spend enough hours doing physical work to expose problems with mechanical wear, thermal degradation, and sensor drift.

A component that performs beautifully in a short demonstration can become expensive to own once replacement intervals and the associated downtime start to matter.

Until those costs come down, two categories of products have a better chance of reaching meaningful scale without subsidies in 2027. One is a new generation of consumer robots that can dispense with expensive general-purpose hands. The other is flexible industrial automation that uses simple fixtures to make selected parts of a task predictable.

Robots sold primarily on the promise of performing a wide range of complex, long-horizon tasks will still have a difficult time finding buyers in large numbers.

**27.** Low-cost automated verification could become a common bottleneck for real-world RL, unattended operation, and outcome-based pricing.

Once a robot can explore, recover from mistakes, and run experiments on its own, figuring out whether it succeeded can be harder than getting it to execute the action in the first place.

A camera can show that a robot tightened a bottle cap. Is the bottle sealed? The robot inserted a connector. Is the circuit complete? The assembly looks right. Is it within tolerance?

Existing inspection equipment can be expensive to repurpose across tasks. If the cost of verification stays high, it will be difficult to generate reliable reward signals at scale for real-world RL. The same problem makes it expensive to run a workcell unattended or charge a customer for each unit of acceptable output.

A single policy might generalize across dozens of objects and environments while every new task still requires its own inspection equipment, reward function, and acceptance tests.

A robot can be general-purpose even if every deployment is still a custom engineering job.

Robot capabilities may generalize across tasks much faster than the engineering required to deploy them. Some of the first applications to scale in 2027 will likely be those where the inputs vary considerably but the definition of a good outcome stays the same and is inexpensive to check.

**28.** More of the robotics development cycle will go toward resetting workcells, getting time on real hardware, and running regression tests before a release.

As writing code and collecting routine demonstrations take less time, the hours researchers spend putting objects back in place and waiting for a robot to become available will account for a growing share of the development cycle.

There is also a fundamental limitation to regression testing with recorded data. A new policy may choose to move a camera, probe an object, or approach a grasp from a different angle.

Replaying yesterday’s camera feed can tell you whether the new model still recognizes a part. It can tell you whether the policy would have moved the camera. It cannot tell you what the camera would have seen had it moved.

That distinction becomes more important as models take a more active role in gathering information about their surroundings.

Many of the facilities built to collect teleoperated demonstrations in 2026 will begin to double as sites for real-world RL experiments, failure reproduction, and regression testing in 2027.

**29.** Better models will make it possible to simplify the next generation of robots. They will also expose the limitations of some robots already in the field.

For new designs, one of the most valuable dividends of better models is the ability to get the same job done with simpler, cheaper hardware.

Additional degrees of freedom, more elaborate hands, and extra sensors all introduce potential failure points. They also add calibration work and make control more difficult. Some of the most commercially successful new robots may have relatively modest hardware specifications.

The trade-off looks different once a robot has shipped.

Manufacturers hoping to add skills through software updates will find that some capabilities depend on having adequate visual coverage and force feedback. A better model can compensate for some hardware limitations, but it cannot reliably recover information the robot has no way to observe.

Manufacturers that cut too aggressively on sensors may find that each new feature brings more collisions, more stoppages, and more service calls.

**30.** Investors will raise the bar for most robotics startups while continuing to pay a premium for the handful they believe could own the next major computing platform.

As long as general-purpose robots remain credible candidates for that role, a few companies will continue to command valuations well beyond what their current financial performance would justify.

For most startups, the next fundraising round will depend more heavily on evidence of commercial deployment and healthy unit economics.

Companies that make their money by selling machines, controlling manufacturing costs, and managing distribution will increasingly be valued like hardware manufacturers and systems integrators.

Companies seeking the valuation multiples of a technology platform will need to show that their engineering carries over across customers, that they can generate recurring software revenue or charge for outcomes, and that their gross margins hold up after accounting for model API fees, remote operators, repairs, consumables, and field engineering.

What will separate robotics companies in 2027 is how much it costs them to turn a successful demonstration into a profitable deployment, and how much cheaper it gets the next time around.

For robot manufacturers, two questions will be particularly revealing.

When the next generation of frontier models arrives, can a manufacturer reduce the need for human intervention and sell new capabilities to customers who already own its robots, all without a hardware upgrade? How much of that additional revenue will the model provider capture?

And as the fleet grows, can the company develop new skills faster and bring down failure rates without expanding its R&D budget and physical testing infrastructure in lockstep with shipments?
