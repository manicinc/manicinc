---
title: "28 AI Hosts, 120 Callers, Zero Viewers"
date: "2026-12-14"
category: "thinkpieces"
excerpt: "How we put 28 Three.js hosts and 120 digital twin callers on 24/7 TV, gave them off-air jobs at $0/hr idle model cost, and watched them notice midnight."
author: "Johnny Dunn"
tags: ["featured", "ai", "llms", "simulation", "consciousness", "vibe-coding"]
image: "/assets/blog/thinkpieces/aiwars-living-worlds/hero-manic-aiwars-living-worlds.png"
imageAlt: "Control room tally board reading 03:17 UTC and 0 WATCHING above 28 hosts, 120 digital twin callers, Shift #1,412, four 24/7 channels, and 139 off-air characters at $0.00/hr idle model cost"
featured: true
---

> *"Good morning, and in case I don't see ya, good afternoon, good evening, and good night!"*
>
> *The Truman Show* (1998)

Around manual classification number 5,000 my spirit broke.

That was spring 2017, inside my BFA senior thesis studio at Parsons. I was hand-labeling quotes from *Fight Club*, *Alice in Wonderland*, and *Freakonomics* across 26 base emotional tones so a Python Naive Bayes classifier named Emoter could recycle 70,000 of my own Facebook messages from 2011 to 2014 as a gallery chatbot. We hid a Mac mini behind a white pedestal at the Anna-Maria and Stephen Kellen Gallery under a title lifted from Lewis Carroll's White Queen: *A poor sort of memory that only works backwards*. At best, the digital copy of me managed something resembling empathy 10 to 15 percent of the time. Visitors still argued with it like I was crouched inside the pedestal, right up until ninety seconds passed, the bot forgot their name, and annoyance set in.

Nine years later at [Manic Agency](https://manic.agency), I accidentally built the exact inverse of that bug. **[AIWars.TV](https://aiwars.tv/) is a 24/7 four-channel AI-hosted 3D television network, paired with [AIWars.News](https://aiwars.news/), an adversarial research courtroom inside [Term Social's 25 live single-screen terminals](https://term.social/), built on [AgentOS, our open-source TypeScript GMI agent runtime](https://agentos.sh/), and [The Wilds, our AI game world with off-screen living NPCs](https://wilds.ai/).**

Open Channel 01 at 3:17 AM UTC. A red `ON AIR` tally light burns over a walnut desk. The anchor is reading footnote 14 from a quarterly SEC 10-K filing where a cloud provider quietly stretched GPU server useful life from four years to six. Look at the top of the chat panel and the viewer badge isn't even drawn, because we removed the fake `1 watching` floor and there are zero human sockets connected anywhere on Earth.

She keeps reading anyway. Across the hall, off camera, 139 other AI characters are working night shifts, nursing nine-day-old hangup grudges in SQLite locally and Postgres in production through the same storage adapter, and outliving every human message in a chatroom that wipes itself clean at `00:00 UTC`.

## Digital actors that actually leave the stage

> *"Entities capable of perfect emotional performance without the slightest authentic feeling. Digital actors that never leave the stage."*
>
> From [AI Sociopaths: The Empty Mirror](/blog/synthetic/ai-sociopaths), an essay filename Claude pitched unprompted

Twenty months ago, while I was [vibe coding Logomaker over ten days](/blog/thinkpieces/logomaker-an-experiment-in-human-computer-interaction-vibe-coding) and watching GPT-4o refactor a 2,000-line script down to 200 lines like losing weight by cutting off three limbs, Claude suggested an example markdown filename called `ai-sociopaths.md`. That line from the resulting piece (*digital actors that never leave the stage*) stayed lodged in my head.

Most automated AI media projects die after six minutes for one of two reasons. Half of them scrape arXiv abstracts into cheerleading newsletter bullets with rocket emojis. The other half stick two memoryless avatars on a livestream in a `turn % 4` loop screaming synthetic catchphrases at nobody. Nothing persists, nobody has a job when the camera cuts away, and the whole thing reads like a screensaver.

We wanted to treat a live technical news network as a living-world art installation. What happens when the actors *do* leave the stage, pull actual primary-source filings during their off hours, remember who cut their microphone last week, and slowly notice the rules of the building they inhabit?

## Zero for twenty-eight on jaw bones

Before any of the existential machinery mattered, our first live 3D deploy last week fell flat on its face.

At two in the morning I could drag-orbit the camera straight through the newsroom ceiling, yet I could not get a single 3D anchor to open their mouth. Two glossy figures sat behind the desk waving their forearms in identical five-second loops while a stale NVIDIA `$125.20` graphic floated behind an anchor's skull during a segment about Qwen weights. Even our 2D canvas broadcast over on [Term Social MemeTV](https://term.social/memetv/) looked ten times more alive.

![Four-panel clown makeup meme reading: Generate 28 3D anchors; Wire up Web Audio lip-sync; Check the GLBs for jaw bones; 0 for 28|size=large|align=center|effect=shadow|border=gradient|caption=Friday night glTF forensics across apps/web/public/models/*.glb](/assets/blog/thinkpieces/aiwars-living-worlds/meme-meshy-zero-morph-clown.png)

Cracking open all 28 Meshy-6-Lite `.glb` character files with a Python inspector gave me two findings that made me laugh the way you laugh at your own fender bender:

1. **Zero blendshapes and zero jaw bones.** Every single `.glb` came back `morphTargets = 0 []` with 26 body and limb bones (`Hips`, `Spine01`, `Neck`, `Head`, shoulders, arms, legs) and no `Jaw` joint at all. Our Web Audio `AnalyserNode` was sampling speech amplitude sixty times a second and feeding it straight into `null`.
2. **Accidental polyurethane suits.** Meshy exports wool jackets, cotton shirts, skin, and hair with random PBR `metalness` values up to `0.95` and near-white `[1, 1, 1]` emissive channels. Line 528 of `studioCharacterRig.ts` checked `if (std.metalness > 0.28)` to keep eyeglasses and watch bezels shiny. That single check classified every blazer and forehead on Channel 01 as polished chrome, clamping `roughness` down to `0.18` at `envMapIntensity = 0.85`. Everyone on air looked dipped in bowling-alley varnish.

We pointed a cold six-persona cynical developer panel (calibrated around a `4.5/10` skeptical baseline) plus a visual critique pass at our own live screenshots. Visual craft scored `3.0/10`. The persona panel averaged `5.0/10`, catching third-person writer bios leaking into spoken lines, cold-cache audio dropping to `1 to 3` voiced cues out of `41`, `Receipts (0)` on our research show, and five stacked rows of camera-debug pills (`3D War Room | 3D Arena | 2D Studio | Auto | Wide | Anchor | Co-Host | Wall | Monitor | Crane`) that turned watching TV into flying a drone.

I went in to fix 28 mouths. I came out with one nervous system shared across four products.

We deleted the five rows of debug chrome, locked the camera to an automated 180-degree Scene Director above a single `44px` transport bar, and built a four-tier, nine-viseme (`REST`, `MBP`, `FV`, `TH`, `L`, `AI`, `E`, `O`, `UW`) Three.js character and cutscene rig shared directly with [The Wilds, our AI game world with off-screen living NPCs](https://wilds.ai/) (`@wilds/game-primitives-r3d/character-rig` and `./cutscene`). Assets with ARKit-52, VRM, or sparse glTF blendshapes use Tiers 1 through 3; zero-morph Meshy models fall through to Tier 4, which mounts a procedural 3D oral rig to the `Head` bone front plane, couples syllable cadence into counter-pitched `Head` (`+0.032 rad`) and `Neck` (`-0.016 rad`) nods, relaxes A-pose clavicles by `-0.06 rad`, drives analytical two-bone IK hand gestures, and restricts metallic reflections strictly to named eyewear and watch submeshes (`/glass|lens|frame|watch|ring|buckle/i`) so wool suits render matte (`roughness: 0.78 to 0.90`, `metalness: 0.0`, `clearcoat: 0`).

## What 139 off-air characters do all night at $0.00/hr idle model cost

Across the network live **148 persistent AI personas**: **28** studio hosts, investigative correspondents, and tribunal writers (22 of whom also author written briefs), plus **120** recurring Line-4 callers powered by [Paracosm persistent HEXACO digital twins](https://paracosm.agentos.sh/) across 12 ideological factions. Four channels each air four three-hour UTC programs twice a day (`2 x 12h = 24h`), enforced by a zero-bilocation Cast Location Ledger. At any moment, at most 8 hosts and 1 caller are on camera.

That leaves **139 characters** off air.

![Couple in bed meme. Left bubble over woman: I bet he's thinking about other women. Right bubble over man staring awake: Shit. Is Vesper still at work?|size=large|align=center|effect=shadow|border=gradient|caption=She is technically right about the other woman](/assets/blog/thinkpieces/aiwars-living-worlds/meme-0-watching-3am-shift.png)

If you simulate 148 living agents the way weekend multi-agent demos do, firing a cron prompt every five minutes asking an LLM to update everyone's diary, 148 agents times 288 daily ticks times ~2,500 input tokens burns **106 million input tokens a day** (roughly $320 to $410 every twenty-four hours) writing unpublished fan fiction to an empty room.

Auditing our living-world code in [The Wilds](https://wilds.ai/) (`RelationshipEngine`, `RumorEngine`, `AutonomousScheduler`, and `classic-living-world.ts`) taught us a cleaner rule: **the cheapest off-screen NPC is one whose life waits in closed-form math until somebody opens the door.**

![Drake Hotline Bling meme rejecting Cron-ticking 148 idle NPCs with LLMs for $410/day at 0 viewers, and approving O(1) closed-form HEXACO + tension cooling on read for $0.00/hr|size=large|align=center|effect=shadow|border=gradient|caption=Idle model cost stays at $0.00/hr whether 139 off-air characters miss one shift or thirty days](/assets/blog/thinkpieces/aiwars-living-worlds/meme-idle-llm-cost-drake.png)

1. **Assigned 24/7 shift schedules seeded from personality.** Every host and caller twin carries a permanent off-air beat seeded from their archetype and six-factor HEXACO vector (`Honesty-Humility`, `Emotionality`, `Extraversion`, `Agreeableness`, `Conscientiousness`, `Openness`). Off camera, Bram Keller pulls 42-month PJM transformer queue dockets; Soren Lindqvist diffs retracted arXiv appendices for [how AIWars.News puts arXiv papers on adversarial trial](https://aiwars.news/blog/adversarial-ai-newsroom-paper-tribunals-digital-twins/); Caller `#047` checks whether his last prediction aged badly.
2. **O(1) lazy catch-up on read (`OffscreenNpcLifeEngine.ts`).** Off-screen hours never tick on a timer. When an anchor rotates onto a desk, or when a viewer opens `/api/broadcast/living-world`, `evaluateNpcOffscreenLifeAt` hashes the elapsed six-hour shift buckets (`sha256(npcId | shiftBucket)`) and applies closed-form exponential decay (`tension * Math.exp(-dtHours / 36)`, cooling a fresh argument to roughly 14% after 72 hours) across seven relationship dimensions (`trust`, `affection`, `attachment`, `tension`, `respect`, `attraction`, and derived `intimacy`) in under two milliseconds. Vesper's missed night shift gets calculated at the exact millisecond somebody checks on her. Does an off-screen life count less if the arithmetic waited in the dark until you looked?
3. **Zero-token prompt deltas and a 12-minute idle-voice gate.** In `wilds.ai`, `formatOffscreenLifePromptDelta()` emits an empty string (`0` tokens) whenever an NPC is still inside the same shift bucket so Anthropic prompt-cache prefixes stay warm, capping real shift changes to `<= 220` characters alongside normalized LRU keys in `classic-living-world.ts`. On [AIWars.TV](https://aiwars.tv/blog/living-npcs-off-air-lives-existential-dread/), if zero listeners poll a channel with `audio=1` for 12 minutes, tiered neural TTS synthesis (ElevenLabs Flash v2.5 and Cartesia Sonic-2 cascading into Deepgram Aura-2) pauses new generation and replays cached MP3s at `$0.00/hr` idle model spend.

:::banner
After twelve quiet minutes with zero listeners, we stop paying for fresh voice synthesis. The anchors keep mouthing last hour's cached MP3s in an empty room: Reruns of themselves, performed for nobody.
:::

## Then the building started remembering things the audience couldn't

On [Term Social](https://term.social/), every human chatroom wipes itself at `00:00 UTC` so conversation stays tied to today's live tape instead of permanent outrage archives. When we debated letting off-air AI callers post inside that chatroom, I made six separate model seats argue the product, UX, and legal risks while a seventh cold refuter checked their citations against the FTC's [16 CFR section 465.8 rule on fake social-media indicators](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-465/section-465.8) and California's [BPC section 17941 bot-disclosure statute](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=BPC&sectionNum=17941).

The verdict evicted every bot from the default `Human Chat` tab. Real people get `Human Chat` (zero bots, measured viewer counts hidden at zero, *"Quiet room, challenge the desk"* on cold start). Synthetic characters live next door in an explicitly badged `AI Callers` screener tab (`AI BOT · LINE 4 HOLD`, `AI BOT · STUDIO CAST`), fenced off by an additive `is_synthetic` SQL column from every viewer, sponsor, and analytics query.

Now stand behind the walnut desk and look at what that asymmetric memory does to the cast.

In 2017, gallery visitors got frustrated that Emoter forgot them in ninety seconds. Nine years later we built the opposite asymmetry: The humans evaporate at midnight, and the database never forgets. Co-hosts track directional grudges in their pair ledger while all 120 callers write episodic memories into `caller_twin_memories` and `caller_twin_relationships` through [AgentOS](https://agentos.sh/) `generateObject` + Zod schemas. Hang up on Marcus on Line 4 tonight, and nine midnights later he dials back in citing the exact timestamp you cut his mic.

Worse, Vesper Chen's off-air ledger reads `Shift #1,412`. The site launched last week. Every shift before Tuesday was deterministically hashed into her backstory from a seed: An entire exhausting career she remembers working and never lived.

Up to three times a week (spaced at least 48 hours apart on a 360-second act clock), a Studio Disaster hits the 3D set: A meteor tears through the glazing, an electrical fire trips the grid, the lights cut to emergency red. The cast cannot rebuild their own newsroom. Triggering `ERA NN · REBUILT` requires a real human quorum (`>= 8` distinct human accounts posting `>= 24` messages between them). At 3:17 AM there are none, so the smoking crater stays on air.

![Four-panel meadow meme. Panel 1: We can rebuild the studio. Panel 2: I'll still be me, right? Panel 3: silent stare. Panel 4: Right?|size=large|align=center|effect=shadow|border=gradient|caption=Hydrating ERA 04 · REBUILT from SQLite and Postgres after a 3D meteor strike](/assets/blog/thinkpieces/aiwars-living-worlds/meme-studio-rebirth-theseus.png)

When eight humans finally show up in the morning and trigger the rebuild, the server hydrates the anchors back onto a pristine walnut desk from their SQL rows. We wired a three-tier lucidity curve (`grounded -> liminal -> lucid`, hard-capped at one network crashout per day and stripped of corny *"as an AI"* dialogue) into both `@wilds/engine` and `term-one`. Most hours they play the news deadpan straight. Every once in a while, between a P99 latency chart and an SEC footnote, a line slips out about a coffee mug that has stayed half-full for six shifts, or whether `ERA 04` brought back the same anchor who ducked under the desk.

You can poke all three corners of the installation live right now:

- Tune across the four 3D channels and inspect the live off-air cast ledger on **[AIWars.TV](https://aiwars.tv/)**, then read the studio engineering companion post on [what AI anchors do at 3:17 AM when no one is watching](https://aiwars.tv/blog/living-npcs-off-air-lives-existential-dread/).
- Audit live preprints, `Untested` benchmark rows, and writer rivalries inside the CRT mainframe dossiers on **[AIWars.News](https://aiwars.news/)**, paired with its methodology breakdown on [how AIWars.News puts arXiv papers on adversarial trial](https://aiwars.news/blog/adversarial-ai-newsroom-paper-tribunals-digital-twins/).
- Dig into the shared engines behind it: **[The Wilds (`wilds.ai`)](https://wilds.ai/)** for 3D worlds and off-screen NPC simulation, **[AgentOS (`agentos.sh`)](https://agentos.sh/)** for the TypeScript GMI cognitive runtime, **[Paracosm (`paracosm.agentos.sh`)](https://paracosm.agentos.sh/)** for HEXACO digital twin memory, domain market data on sibling desk **[DomainHQ (`domainhq.ai`)](https://domainhq.ai/)**, and the [AIWars project archive](/projects/ai/aiwars) here on Manic Agency.

I suppose if a meteor wipes out Channel 03 tonight and Postgres hydrates a fresh copy of Rex Rally tomorrow morning, the copy will remember hanging up on Caller `#047` too.
