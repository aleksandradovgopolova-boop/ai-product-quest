# Buildworld — story and character canon v0.5 (proposed production direction)
## Premise
21 fictional days until the creative waterfront neighborhood's open house. Zoe promised Lina a bouquet preorder site. Her habit is to start enthusiastically and overbuild; this time the player helps her finish. Zero is her self-built mischievous pocket-sized robot, a comic foil and diagnostic partner, not an omniscient tutor. The player owns decisions. No real countdown or punishment for absences. All customer data and artifacts in the playable are fictional training material.
## Duo
Zoe: warm, impulsive, irreverent, contemporary conversational RU (ты), natural EN. Pink asymmetric bob, square black headphones, plum/cream striped knit, charcoal cargo. Zero: compact ivory wedge shell, charcoal screen with amber eyes, asymmetric antenna, one broad wheel, folding arms, fuchsia accent. A friendly prankster who overdoes experiments and makes dry jokes; never mocks the player, lies about evidence, or sabotages real code. He is genuinely good at checking facts and failure cases. No pet health or guilt mechanics. Their argument is about approach, not competence. Zoe grows from impulsive to deliberate builder; Zero learns data doesn't replace people.
## First playable scene
Five brief dialogue beats with skip, optional replay and language switch; an interactive old cart reveals delivery price at checkout, a clue rather than proof of causation. No XP for clicking dialogue. No real payment. Continue to map and the existing nine missions; existing progress/IDs persist. Goal for validation (not measured): meaningful action within 60s, first reusable artifact within 4 minutes. Cart/checkout are simulation. 
## Future 21-day arc (not all implemented)
| Days | Location RU / EN | Beats and artifacts |
|---|---|---|
| 1–3 | База / The Base | Agreement; team roles; product goal and scope |
| 4–6 | Оранжерея / Greenhouse | Missing orders; talk to Lina; evidence and hypothesis |
| 7–9 | Студия / Studio | Bouquet flow; prototype; acceptance criteria |
| 10–12 | Мастерская / Workshop | Architecture; decomposition; review evidence |
| 13–15 | Обсерватория / Observatory | Risk-based tests; reproduce bug; release gate |
| 16–18 | Энергоблок / Powerhouse | deploy and environments; observability; rollback |
| 19–21 | Причал / The Dock | pilot; synthetic launch signal; retro and v1 showcase |
Existing 9 mission IDs remain in the first three playable chapters; the Base briefing is optional. Do not imply all 21 days exist. Introduce missing missions as new stable IDs after reviewing order/migrations. End of Workshop: Zoe calls a green build finished; Zero notices untested rate errors. They revise launch plan. Finale: Lina completes a simulated order; Zero prints v1, Zoe realizes finished beats perfect.
## Art and animation direction
Indie coming-of-age, cinematic matte 2.5D, cobalt/plum twilight, warm practical light, limited textures, graphic silhouettes. No copied characters, logos or game assets. Production model sheets for original duo: front/three-quarter/profile, consistent proportions and wardrobe, six emotions (warm, curiosity, focus, oops, delight, calm), two body poses. Zero body/eyes/antenna layer atlas, motion via 150–450 ms CSS transforms with reduced motion; no perpetual chatter or bouncing. Maintain identity from approved keyframe. Scene art should have negative space for both locales. Code-first assets, WebP/PNG, no Figma. Review at 360px, 768px, desktop, keyboard and reduced motion. Current stills are provisional; no final animation rig implemented.
## Game loop and acceptance
Story problem → interact with object → decide → visible consequence and causal feedback → useful artifact → world change. Optional hints from Zero; no loss of XP/lives. A wrong answer reveals a learning opportunity and retry. Every episode must offer actual practice, not a fake AI run. Avoid duplicate text, tedious click-through, unnecessary badges. Later: visible world change, team progress without leaderboards, spaced recall with novel context, opt-in reminders, apply-to-own-project mode. Ship minimal vertical slices, preserve state, test RU/EN, no grading for story choices.
## AI-native delivery
Human approves story/art canon. Codex orchestrates scenario writer, curriculum designer, game designer, art director, animator, UX editor, accessibility and QA agents. Each episode has reviewed localised content, artifact, state transitions, assets and tests. Keep modular monolith production target, open-source-first, independent from AI-Ops Kit. No Figma.

## Approved Zero model (supersedes all previous wheel and green-eye concepts)
Compact rounded-square cream shell with enlarged black face display, two short articulated arms and booted legs, bent dark antenna with tiny fuchsia tip, small fuchsia tag. No wheels. Golden amber display (#FFB52A) and signature A: asymmetric half-disc eyes and short upturned curved line mouth without teeth. B softened trapezoid eyes and C tilted rounded strokes are animation key poses. Use a single blank-screen body sprite with separate digital expression layer. No face re-generation per emotion. Optional taps cycle a few short jokes; in error state offer gentle reassurance, no mocking learner. No impact on XP or progression. Current CSS expression animation is a first implementation, not full body rig.
