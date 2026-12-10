# Core race mechanics vs. course data

One driver, three courses. Coast, City and Wild Ridge should differ in inputs to the shared game rules, not in the rules themselves.

| Core | Same across courses | Course inputs, not gameplay overrides |
| --- | --- | --- |
| Controls and vehicle dynamics | Steering, pedal combination, standard gamepad, Easy grip/slip, powertrain and shifting | Road coordinates and signed grade, lane width, bank, surface grip and drag |
| Chase camera and player presentation | Same rig, field of view, steering sway/roll, speed heave, contact shake, body lean and high-speed suspension | Road geometry and obstacles, plus layered contact/surface motion |
| Surface feedback | Common additive chassis roughness rule | Loose aggregate, mud, joints; moving bridges add their own deck motion. Water spray and sound are conditional effects. |
| Race flow and information | Ready/start, active, pause, finish, timeout, replay and reload recovery; shared race clock, checkpoints/bonuses, speed, results and rival identity | Checkpoint locations and time budgets, finish scenery and music |
| Contact and competition | Same collision rules for equivalent actors, no pass-through, shared feedback semantics | Measured overlap/relative speed, mass, stationary or oncoming actor, two-wheelers, rock or terrain |

Verify parity from the normal menu, with the same input and comparable road, not by comparing different bends or different materials. Accessibility settings apply to all stages. A stage may use a different camera for non-driving presentations or developer diagnostics; neither is a driving rule.

Current audit: all three use the same Easy dynamics and checkpoint/result core. The chase rig and chassis motion are now shared; actual terrain roughness remains additive. The normal Wild Ridge start is stationary like the other two; the opening gate budget increases from 48 to 53 seconds (same-line Windows captures: 42.23 seconds rolling, 46.56 seconds standing). City mixed pedals, moving collision response, collision sparks, and the redundant checkpoint callout were aligned. Wild Ridge keeps the collision shape active while the impulse is cooling down. Ordinary moving impacts use one severity curve; route adapters still supply contact geometry and measured motion. Reload recovery is now shared across the three stage entries. It returns to a paused version of the last race on the same browser and origin: elapsed race time, grid/road position, vehicle momentum, checkpoints and awards, and rival state are restored. Loading and offline time never count as driving. Transient effects/ambient actors can be reconstructed; the scene is not an exact recording. Again/restart, intentional exit, finish and timeout clear the active save. Practice mode does not save a race. All three feed the same passing-traffic audio mixer; an ambulance uses listener-relative position and audibly different ahead/behind timbre.
