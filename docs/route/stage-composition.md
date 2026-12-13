# 海濱公路 · 暮潮線

行駛里程 9.80 km。以 [road.json](../../content/stages/coast/road.json) 的起跑站號 350 m 為原點，終點站號 10,150 m。HUD 里程和道路站號分開標示。場景來源及投影見[資料說明](../../content/README.md)。與封測比較時請核對[指定候選](../releases/beta-evidence.json)。

## 現行路線

| HUD km | Driver experience |
| --- | --- |
| 0.00–0.90 | Farm courtyards and a canal edge. A first sweep at 105 m leads to traffic, then an open S. |
| 0.90–2.45 | Two tilted headlands, an accident scene with a recovery lane, and the first braking corners. |
| 2.45–3.47 | Release into a shallow river valley with flat fields, loading sheds and farm homes. |
| 3.47–4.51 | A tighter saddle and a cut slope hide the bay until the turn opens. |
| 4.51–5.72 | Kenting water, swimmers and lighthouse in the sunset sightline. |
| 5.72–6.75 | Exposed tidal rocks and water channels lead toward the port. |
| 6.75–7.45 | A high overlook gives the working harbour, its fleet and its quiet basin room. |
| 7.45–8.75 | The long blue ridge brings the rock face back alongside traffic. |
| 8.75–9.80 | Fields open out again. Pools from the roadside lamps mark the final run. |

## 版本沿革

以下保留各輪試駕、配置決策與未解問題，僅描述當時版本。舊埠號、14.2 km 站位、派工與待驗收狀態不適用現行版本。

### Local 5482: scenery production closeout and finale review

Rechecked the full route from the normal race menu, with chase snapshots across the starting farms, chalk cut, river valley, village, cove and bathers, both lighthouses, harbour, Blue Ridge/Slate Gorge and the finish. Finished the visible placeholders: both dry repair sheds now use matching structural details and distinct fitted fleet hulls, the quay ice house and gear store have working façades, greenhouse bays have ribs and vent panels, and the net racks use an open weave. The layered inland cuts stay exposed but use irregular bands, weathered joints and scrub transitions. The finish gantry now has a framed fascia and braced piers. Near-road work props use the same mesh batches; the weathering uses one additional read of the existing terrain texture on exposed rock only. No new native DCC source, asset downloads or frame-time claim.

The two gallery lighthouses use the main-menu red/cream bands and red caps with the same optic and surveyed footings. Coconut palms are a small minority of all vegetation; dry shoreline pockets on the seaward side get most of them, with an occasional inland tree. Existing structure clearance and the original sightlines are retained. See the [local chase and menu review](http://127.0.0.1:5482/captures/menu-coast-5482/). Windows desktop checked; Pixel 8 and visual acceptance are still pending.

### Local 5474: coastal life and evidence pass (historical)

After the report of block-like race-finish crowds, rechecked the normal chase view across the 9.8 km course: farm grid, cut slopes, farm courtyards and village, coastal reveal, the bathing cove, exposed rock, the repair shed and harbour, Blue Ridge/Slate Gorge and the finish fields. Keep course, traffic and contact data unchanged. Route coverage and same-angle views are kept in the [local review](http://127.0.0.1:5474/captures/coast-life-5474/).

The finish uses rounded spectator silhouettes, individually timed gestures and safe footing outside the landward drain. Shore-side shoppers and bench sitters now reuse the Kenting figure library, with standing, talking, walking, seated and sand-play poses instead of the old prop blocks. Animated swimming groups use connected shoulder/elbow/hand segments, body roll and flutter kicks, sharing the existing wave and draw batch; waders and floats keep their existing immersion. Existing boat patrols and wave sampling are unchanged, but hulls gently rock by type and wake strength follows measured motion. Gull flight and steering cues remain as-is.

The Blue Ridge exposed rock is intentional (a cut slope against grass on shallow slopes). Its broad stripes and abrupt rock-to-grass transition are not final art. Keep the contrast; break up the straight repetitions and improve the transition on a separate landform materials pass. No new Blender/GLB assets, textures, repeated shader passes or remote release in this change. Pixel 8 and visual acceptance remain separate.

### Local 5470: dusk skyline and building clearance

Near the blue-ridge approach (about 7.33 km from grid), the late fog used to paint distant shore geometry a bright blue-grey. The existing depth fade now picks a cooler dusk value, gently warmer toward the sun. No changes to fog distances, camera far plane, streaming windows or per-pixel shader work. The matched 300 km/h chase view retains the foreground while the distant shore recedes. See [local comparison](http://127.0.0.1:5470/captures/coast-5470/).

Both coastal tree-placement paths now use a shared world-space house and roof footprint check at the current tree scale. No tree that intersects a checked footprint is emitted, including across worker chunks. On the deterministic render-instance audit, 56 of 1008 trees were blocked and 952 retained their original positions. No scene layout, driving rules, or City changes.

### Local 5468: first coastal asset reuse trial (historical)

Michael accepted the difficulty and opened Asset Production on November 28. This first **existing-art** trial replaces only the temporary hull in the right-hand repair shed entering the harbour. Site stays at track station 6926 (6.576 km from the standing grid). Reuse the coast fleet’s working fishing boat, recolour its hull and trim, and fit it onto dry-dock supports in the original shed footprint. The boat and shed remain one existing streamed draw with vertex colours; no new texture downloads. The other repair shed is unchanged. No road, shoreline, traffic, warning, collision or camera change.

Windows Chrome entered normally, passed the shed at 290–291 km/h, finished and replayed; matched chase stills are in the [local comparison](http://127.0.0.1:5468/captures/coast-art-5468/). The new Blender/GLB source pass for the shed remains a separate gate; no new source or external asset was imported. Pixel 8 performance and Michael’s visual approval remain open. Do not scale the trial across the chapter before review.

### Local 5450: less steering sway

The steering-only lateral offset and roll are 10% smaller than 5448. Keep speed taper, chassis vibration, camera heave, collision impulse and stabilized occupants unchanged.

### Local 5448: stable cockpit occupants

Steering pan now ramps with speed: the existing top-speed response stays, low-speed movement is more subdued. Cabin occupants and steering-wheel assembly use the unshaken car pose. Chassis vibration remains; look, steering, hair and performance animations keep their own motion. Shared across Coast and City. The accepted course, traffic and handling are unchanged.

### Local 5446: finer chassis texture

Michael accepted the Coast difficulty after playing 5444; course, traffic and handling are held unchanged. Chassis pavement oscillation is 35% faster and 35% smaller than 5444. Review of the reference 10–12, 13–15 and 17–19 s: the strongest swing is not the fastest moment; it aligns with line changes. Clip speed range is narrow and steering not instrumented, so no original speed curve can be inferred. Steering remains the primary source, with near-stop fade and gentle speed accent. At top speed, pan gain matches 5444.

### Local 5444: calmer chase, same Coast difficulty

Chassis pavement heave and pitch reduced 65%; camera pavement heave reduced 50%; steering-induced pan and roll reduced 20%. Collision lateral impact and damped timing are maintained; vertical impact is softer. Forward target stabilization and reduced-motion behavior unchanged. This is a presentation-only comparison against 5438; do not change race, traffic or handling until Michael tests the camera.

### Local 5438: optical motion and finish feedback

The reference recording was reviewed at normal intervals and in closer samples near the early scrape and late high-speed traffic. The nearby car body and road edges visibly move more than the farther task-relevant cars. That appearance is consistent with a separately stabilized sight ray and positional camera movement; the reference implementation is not known.

The shared chase adds small speed-dependent body heave, a short steering response, and a bounded decaying impulse from actual impacts. Its extra camera displacement pivots around the selected forward sight ray, without aiming the base chase at the other car or affecting handling. Manual orbit, replay/reset and reduced-motion paths do not inherit steering shake. Coast and City both use the shared treatment. Automatic braking after crossing FINISH now feeds the existing rear tire smoke and line marks without moving the scored finish time.

The separate Coast route pass extends pressure through linked direction changes and staggered moving civilian packs. The tutorial, downhill/uphill rules and cove / finishing acceleration opportunities remain. Player feel is pending the local 5438 test; no new production art.



### Local 5430: fast lines, readable mistakes

Easy no longer imposes an engine cut or extra slide drag solely for cornering; it still takes steering and line choice to keep the car on clean asphalt. Throttle still trades against lateral authority. Grades, driver braking, actual loose surfaces and collisions have their own effects. Both playable stages use the same rule. City tarmac remains non-penalty up to contact; concrete still affects the car on contact.

An A/B across Blue Ridge (same desktop driver and seed 244, full throttle, no new contact or off-road in the measured bend): old speed fell from 293 to 181 km/h; the clean new slide stayed at 300 km/h. Once clean lines can be faster, the previous 45% near-top dwell is not a required result. The comparison is about when and why speed is lost, not forced below a target.

#### Coastal runoff

The chalk descent, Saw Cut and Blue Ridge now move the seaward guard outward by 5.8 to 6.8 m, with a shallow compacted-sand catch bed outside the same 11 m asphalt edge. Its bank and camber follow the roadway before blending into unchanged foreshore. The soft surface is visible before any rail contact: it tapers in and out over 84–96 m on site, uses the existing sand material and generates the existing ground-contact feedback. The inland U-channel, access slabs, training section, road layout and traffic recipes are unchanged.

Coast surface sampling now gives blacktop full grip outside the lane lines, both on the seaward apron and the corresponding blacktop up to the right-hand ditch lip. Only the visible soft surface supplies gravel drag. The guard and collision boundary use the same lateral clearance. In normal-menu Chrome, live traffic remained active; road probes reported asphalt at -10.7/-9.5/+9.4 m and sand at -11.4/-13.5/-15.5 m on the Blue Ridge. In matched inputs starting at 270 km/h, centre lane and paved apron each read 269.5 km/h after 0.20 s, versus 251.2 in sand, before any rail contact. A complete missed steering input slowed from roughly 289 to 259 on the bed before the first rail impact. This test isolates Coast's runoff behavior from separate Easy acceleration tuning.

### Local 5428 coastal rhythm candidate

The opening and its first checkpoint are unchanged through station 2820 (HUD 2.47 km). The race is still 9.80 km. The curve profile now switches from a chalk-cut/river-valley pair to the saddle, gives the bathing beach room, pairs the tidepool notch with Saw Cut, opens the working-port pass, and gathers technical turns again on the Blue Ridge. After Slate Gorge, the floodplain opens into a 505 m true straight. No extra accident sites, speed zones, lane drops or cross-stage handling tweaks are part of this route pass.

Composition keeps the known scenic anchors, water, topographic chapters and sunset. Shelterbelts and buildings are pulled back where the beach reveal, tidepool exit and ridge entry need sight distance. The outside of the saddle, tidepool notch and Slate Gorge get visible rail on the landward drain edge, aligned with the existing 10.12 m contact boundary; the seaward asphalt apron is unchanged. Ordinary post-tutorial sweeps and return bends do not need guide boards. Four red boards accompany each of the five technical entries and become fully visible only in the final 175 m.

Desktop Chrome chase test: same deterministic road traffic seed (244), same Easy handling, from the grid with ordinary civilian traffic, rivals and checkpoint clock. Both inputs finished within the checkpoint budgets and neither went off road. Near cap means at least 294 km/h, not gas pressed. Times and percentages exclude the unchanged tutorial and first checkpoint.

| Scripted line, same policy each build | Old alignment (5426) | Candidate (5428) |
| --- | ---: | ---: |
| Held gas: post-tutorial elapsed | 97.9 s | 99.0 s |
| Held gas: fraction of time near cap | 48.4% | 44.8% |
| Held gas: Easy slide blend > .2 | 11.1% | 15.2% |
| Lift/brake policy: post-tutorial elapsed | 107.7 s | 105.2 s |
| Lift/brake policy: fraction of time near cap | 34.6% | 36.1% |
| Lift/brake policy: fraction of time braking | 2.8% | 1.1% |

The same held-gas steering logic changes from 44% near cap to 14% at the river link and 22% to 10% on the ridge. Conversely the last roughly 490 m on the measured finish run holds 300 km/h for 5.8 s, even though the race still presents live traffic. The slower input policy is cautious, not the intended solution or a sample of human driving. The result is a different distribution of steering/pass decisions, not a claim that the old road actually sat at 300 km/h for 80–90% of the measured run. This pass stops at Composition for driver acceptance; no new production assets. Pixel 8 feel and real controller runs remain for acceptance.

### Default player handling (5426 local integration)

Coast Highway and City Expressway share Easy (一把進彎). Steering into a technical bend at speed initiates a controlled slide without pedal timing; easing the input settles it. Small corrections and straight braking do not initiate drift. Rear slide has its own tire feedback; hard braking has separate lockup feedback. Lift/reapply is optional. START has no countdown. The older lab links are comparisons, not defaults.

**Required before handing off future driving changes:** enumerate all playable entries in `src/racing-stages.ts` and test the normal main-menu route, sharp bend and negative controls, finish/checkpoints, and replay for each. Grand Canyon is not yet playable. See the mandatory driving gate in `AGENTS.md`.

### Historical 5420 driving review (superseded controls)

Four red chevrons mark only corners where ordinary grip steering and a throttle lift run out of pavement at a representative race entry speed. Coast signs the saddle counterbend, tidepool notch, blue ridge entry and slate gorge. City signs six technical corners; ordinary park and bridge sweepers carry no bend boards. They fade in together from 195 to 175 m before entry, giving about 2.1 seconds of full contrast at 300 km/h. The fishing harbour at station 7507 uses the bathing beach’s gallery, roof and rotating optic on its surveyed footing. The left pavement extends to 11 m from road centre. Grip and off-road feedback now both follow that apron.

The inland U-drain has its own longitudinal profile below the shoulder. Concrete and water share a common grade through banks and chunk joins. Farm crossings and town lids remain at road level. Surface ripples follow downhill reaches and settle at divides.

Both tracks retain the 5416 centre steering response. Slides require 98% steering travel, at least 97.2 km/h on a controller or 144 km/h on touch. Heavy braking has its own wheel-lock effects. Four sequential coastal opponents build in pace across the route. Local candidate for Michael’s playtest.

### Local 5416 · Landward settlements and driving controls

From the standing start (absolute station 350 m), the driver sees the rice works and glasshouses against the inland hills. Shelterbelts gather around the saddle and break to reveal the bay. Lodgings overlook the bathing beach. Net lofts, a repair shed with an open hull and harbour homes occupy the working shore. The ridgeline between these settlements remains exposed. The finish returns to open fields and a grain dryer. Parcels and tree roots follow the sampled ground; roof outlines, courtyards and work bays supply the near and middle distance. Layout stations in `coast-inland-blocks.ts` use track metres; subtract 350 m for distance from the grid.

Both race entries use the metropolitan fleet geometry, physical service-vehicle sizes and emergency voice. Coast supplies its own incident and traffic schedules, first teaching bus and dusk running lights. The fixed Riviera dial sits to the left of the vehicle on both entries. Analogue tyre demand ramps up progressively outside the existing 8% neutral zone; the HUD indicates actual travel, and the 95% slide gate continues to read raw input.

### Local 5412 · Standing starts and coastal corner rhythm

Normal START and retries on both stages use a standing grid. The shared Riviera reaches 300 km/h in sixth at 1.0× world speed. Coast's first gate is at HUD 2.47 km, 60 m beyond the second drift lesson. The remaining gates are at 3.32, 4.65, 6.65, 8.60 and 9.80 km. The six allowances are 65, 25, 38, 50, 48 and 32 seconds. City’s opening sector allows 30 seconds from rest. Finish records use separate standing-start categories.

The saddle before the cove has a later apex. Beyond the lighthouse, a short notch leads to a longer return. In the blue ridge, a broader entry sets up the tight counterbend. These five sweeps keep their integrated change of heading, with extra approach and exit tangent. Earlier lessons, sunset direction and finish stations retain their positions in the route data. The inland slopes around the two tight inside turns use a wider terrain frame beyond the shoulder. Civilian vehicles at dusk show their models and running lights, with the existing crest-risk cue for concealed vehicles.

### Local 5406 · City controls and coastal rivals

City uses the original coast steering chevrons and stacked throttle/brake faces. A touch still steers relative to its initial contact. Both stages use the City Riviera and its two occupants. Coast presents its four sequential challengers with one reused City roadster and alternating teal and gold liveries. The coastal nameplates, five intermediate splits and finish retain their existing rules.

### Local Pixel 8 driving candidate · 5404

On the warm handset, city traffic and active roadsters keep their simulation, while distant colour meshes and moving shadow silhouettes use fewer draw calls. On Coast the simulation advances at its original tick; wheel, light and actor rendering use the display cadence. Streamed wheel triangles can be reused, static nature batches can skip off-camera instances, and the scenery worker prepares the original rice-head placements. Ultra Water and the mobile render buffers remain as authored.

On real landscape-fullscreen Pixel 8 Chrome, stage selection to a usable START measured 26.8 / 24.0 s and 24.7 / 17.3 s for Coast baseline and candidate (cold HTTP / warm repeat). City measured 9.1 / 9.2 s and 9.4 / 5.8 s. The candidate city full-race kilometre means after the opening were 22.8–37.9 FPS. The slowest complete coastal kilometre was HUD 7.65–8.65 km at 16.3 FPS and p95 84.6 ms. The 30 FPS phone target remains open. The local report at `/captures/pixel-5404/launch.html` separates first-start frame spikes from steady driving and includes matched baseline runs.

### Coastal Highway · local 5402 review
The five intermediate gates at stations 1250, 3170, 5000, 7000 and 8950 m record elapsed and sector time. The finish remains at 10150 m. START launches immediately; waiting has no time limit. Four duels remain sequential. Coast labels identify the active rival within 155 m ahead. A mid-course entry skips earlier gates. A restored race keeps its recorded splits.

The full sky and Ultra Water reflection share continuous cylindrical cloud coordinates. Long verge beams use the banked ground at both ends; intentional openings still come from the route. The two inland ranges are baked beyond the route's maximum inland excursion. Foreshore leisure uses the same rock extent as the tidal shelf, with Kenting's sandy cove retained. The landward finish approach has four groups of supporters behind temporary rails.


## Coastal Highway local driving candidate · November 27, 2026

The accepted 5398 route measures 9.8 km from track station 350 to 10,150. In the 5400 candidate, START gives immediate control. The race clock records elapsed time through the finish. The coastal stage uses the City Riviera, analogue steering, lock-triggered drift, six-speed automatic and shared vehicle/barrier contact response. Civilian traffic, hazards and Ultra Water use the 5398 coast setup.

Four individual challengers can join around HUD km 0.30, 2.51, 4.78 and 7.46. A challenger joins ahead in a free lane; the next can enter only after the current encounter clears. Overcoming a rival earns one result credit. Pause and interrupted-session recovery preserve progress. “Saltlight Run” and “Neon Relay” were prototype scores; their generation recipes remain in tools/audio. The current Coastal and City tracks use Sarsaparilla and Contagion respectively (see the music credits). Earlier time budgets and grid counts in this document are historical.


## Local 5398 remake · Last Light Coast

The local Composition trial starts from a new, station-authored alignment. The playable distance from grid to finish is 9.80 km. The 14.20 km 5396 course and the 5394 City candidate remain available for comparison. Published builds have their own release decision.

See the route table at the top of this page.

The lap starts at internal station 350 m. The guided opener ends at station 1250. Including the accident and two braking/drifting exercises, the final early challenge ends at 2760 (HUD 2.41 km), compared with 4350 (HUD 4.00 km) on 5396. The HUD checkpoint positions are 0.90, 2.82, 4.65, 6.65, 8.60 and 9.80 km. On the final Windows Chrome race, the respective arrival times were 21.30, 51.67, 80.52, 112.26, 143.13 and 161.97 s. A script applied throttle, steering and brakes; normal rivals, traffic, physics and collision rules were active.

The road, track worker, shore bake and building placement sample the same alignment. Five near ridges use a shared folded cross-section with broken edges and erosion gullies. Two main tidal reaches expose offset rock beds and admit water through gaps. The farm lots use eleven placements from five parameter recipes, with independent bay width, building depth, veranda, storeys and roof pitch. Grain and flowers occupy the valley floor; the lighthouse and basin retain the Kenting/harbour art. Twilight varies with course progress and uses the same sky in Ultra Water reflections. Roadside bulbs, their patches of light on the asphalt and the last glow on the water provide warm accents near the finish.

The Macro race and subsequent Composition runs were checked from the normal first menu item. Review removed a detached-looking rock overlay, moved fields off steep ground, separated two overlapping moorings and corrected the streetlamp lookup on folded parts of the track. At the first headland, steep strips used to give adjacent triangles different reflection directions. The final pass samples the common ground normal on both sides of each strip and adds a restrained skylight response to the backlit shale and sandstone beds. The local review page at `/captures/coast-5398/index.html` carries the route plot, chapters, same-station comparisons, race recordings and scope of the desktop checks. Pixel 8 and physical gamepad quality remain open. The remaining building and landform surface detail belongs to a later Asset Production decision.

## Prior R1b and R2 handoff (historical roads)

**Status:** R1b Kenting stays accepted. On [Issue #72](https://github.com/michael-wang/OutRun/issues/72), Michael explicitly accepted the playable Working Harbour Macro V4 (`bf6a467`). The separate Composition candidate is local and remains subject to Michael/Julia review. This does not authorize production Blender assets, publication, or Coastal Woods placement.

**Road frame:** Kenting lighthouse track 6020; Working Harbour track 7100–7540, use the seaward early reveal and the existing descent to the unchanged cliff contest at 8410. Exit lighthouse track 7507. HUD = track − 350 m. No added connectors, road reshaping, progress Pace, or camera changes. In published `dev` the older Working Harbour anchor is still historical; the new layout discussed below is the isolated local candidate.

## R1b runtime order and boundaries (historical)

Default Vite/production selection: `VITE_KENTING_INSTALLATION` unset → `immediate`.

| Unit | Current track stations | Meaning |
| --- | --- | --- |
| A0–A6 tutorial | 350–4350, A6 at 4000–4350 | Original accepted road and tutorial interactions unchanged. |
| Kenting reveal | screening mountain starts ~3950; high-curvature right turn ~4635–4785 | Mountain begins during A6; no forced entry Connector. |
| Kenting scenic core | 4850–6250 | Sand, swimmers, shops, nearshore, lighthouse at 6020, shared world sunset. |
| Coast beyond Kenting | 6800–8450 is a continued shoreline, NOT a newly required Connector | Retain the natural post-lighthouse coast to the next race act; no premature harbour/woods packing. |
| Working Harbour | 7100–7540 (local #72 only) | Owner-accepted Macro V4; Composition pending review. The historical 4600 marker remains inactive. |
| Coastal Woods | UNPLACED | Historical 5420 marker is a source inventory reference, **not** an active scene. |

The legacy harbour and windbreak source anchors remain filtered, not deleted. The local #72 harbour is rendered from its own ports and harbour runtime, not the historical 4600 marker. Coastal Woods remains unplaced. The R0 route SVG represents the unmodified shared road, not the added seaward basins or final scenic label sequence.

## R2a source ownership

`content/scenery/coast-neighbours.json` owns a small reusable description of two unfinished scenes. Runtime source consumers derive the original source coordinates from local station offsets; this does **not** place a new independent Scenic Segment.

- **Working Harbour:** 3 historical left-water landings (4490/4570/4775) and 2 working fishing craft (4520/4780). Landing 8920, generic sailing traffic and Sail Bay patrols remain independent.
- **Coastal Woods:** 9 historical inland copse centres (5325–5714), 6 shore windbreak centre positions (5530–5710). The 2800–3000 oak training grove and ordinary background vegetation are not owned by this module.
- Both source segments have `entryPort: null`, `exitPort: null`, and `productionStatus: SOURCE_ONLY`. No final kilometre, yaw, road elevation or Connector is approved yet.
- Segments own scene recipes; Asset Library continues to own shared boats, model geometry, materials and plant effects.

## Portability and cleanliness

`src/kenting-installation.ts` retains explicitly requested `original` and `relocated` modes as **regression fixtures**. The `relocated` fixture shifts the protected core +650 m and exercises the single-road-sampler join implementation. It is **not** the accepted product pacing. The approved production mode is `immediate`, which adds no new road Connector and uses the original shore/farm bake. Its helper `installKentingRoad` exits early on zero delta. Do not resurrect the long approach in ordinary gameplay.

Original R1 relocation comparison SVG/CSV were **throwaway trial snapshots**, not source-of-truth stage art. The versioned R0 `docs/route/coast-master-route.svg` and `coast-profile.csv` remain the current road geometry reference until a later road change.

## R2b — original construction brief (historical)

**Original workflow:** Judy owns Gate 1 route study and Gate 2 playable Macro Layout; after Michael personally accepts the Macro, Judy may perform Gate 3 Composition using **existing assets/proxy geometry only**. Blender/GLB asset production is postponed. Exact ports and road changes remain unapproved until grounded in the actual route/profile and playable evidence. Suggested narrative:

1. Place the **Working Harbour** after Kenting, with realistic quay/waterline, usable vessel patrols, a visually readable approach and a seamless height transition down from the lighthouse high coast.
2. Place **Coastal Woods** after the harbour, maintaining natural inland hills, gradual windbreak, readable roads and re-opening the view before the next contest gate.
3. Add Connectors **only where the adjoining ports require** them; zero-length ports are valid. The old 14.2km stage length is not binding; new geometry may require moving cliff pressure gates, finish, traffic/AI events, bounds and checkpoint positions together.
4. Validate world/Worker/physics/shore single-source agreement and restore every deferred entity exactly once (none left at the old overlapping site). Renew the versioned Master Route SVG, grade/curvature charts and scene inventory when real positions are approved.

**Tests not certified in the GitHub-only editing session.** The owner has personally accepted R1b visual/drive pacing. Before treating *these merged source changes* as fully validated, run `npm run verify:dev` and targeted Vitest tests including `tests/kenting-installation.unit.ts`, `tests/kenting-terrain-installation.unit.ts`, `tests/kenting-boat-admission.unit.ts`, `tests/coast-segment-hud.unit.ts`, and `tests/coast-neighbour-segments.unit.ts`. Verify default start → A6 → Kenting → lighthouse → remaining race, restart, traffic/AI and mobile FPS. Main release stays separate.

### #72 Gate 1 — High rocky coast, then port, then descent

**Local Macro candidate only; NOT accepted or integrated into the regular dev build.** Keep the accepted R1b beach, white lighthouse and existing road centreline. The new harbour never becomes sandy within its own ports; the race stays on top, the working quay stays down by the real water. Commit baseline: `877fc319`. Stations are track metres; HUD = track − 350 m. Heights are world Y, with sea at −5 m.

| Beat | Track / HUD (m) | Road Y | Intent |
| --- | --- | ---: | --- |
| Rocky approach | 6930 / 6580 | 25.42 | Carry the lighthouse headland forward; allow the outer arm to emerge before the whole basin. |
| Entry port | 7100 / 6750 | 25.68 | Existing broad descending-radius turn, not a separate Connector or a new braking challenge. |
| Hero observation | 7260 / 6910 | 25.71 | Near rock lip, forward-left quay and vessel silhouettes, sheltered basin, outer mouth with small navigation beacon. |
| Exit port | 7540 / 7190 | 25.24 | The harbour ends while the road is still on the high shelf. |
| Post-port coast | 7720 → 8250 / 7370 → 7900 | 21.36 → 1.14 | Continue the existing descent, blend rock into sand. The road is ~6.14 m above the sea at 8250. |
| Existing cliff contest | 8410–9220 / 8060–8870 | ~−0.16 at entry | Keep existing braking challenge, later gates, on-road events, finish and traffic stations unmoved. |

**Why this candidate:** The working stretch is 440 station-metres (7.9–5.3 seconds at constant HUD 200–300 km/h before the approach and exit), with grade magnitude ≤0.93% and roughly 19° of heading change. Join length is zero. Existing descent reaches ~4.33% grade outside the harbour. Avoid a tall foreground silhouette that occludes the harbour; the normal chase camera, not plan view, will judge whether the quay can read from ~30 m above water. Existing Sail Bay boat paths and 8920 landing are outside the new port's ownership. The wet/dry shore mask and rendered terrain must share the local profile; the mask alone cannot make a cliff or sheltered sea state.

**Alternatives:** A harbour on the existing 7580–8250 descent keeps the same track length but falls from Y24.75 to Y1.14 inside the port, contradicting the high-rocky-shore brief. Extending the plateau and moving the descent downstream can lengthen the hero view, but affects the 8410 contest and may require remapping all later gates, events, traffic ownership, checkpoints, stream limits, and finish as one change. Revisit this only if the elevated existing-road candidate cannot give a legible and physically coherent view at speed.

Gate 2 must validate actual normal-chase approach/reveal/hero/exit, independent Sail Bay patrol clearance, seawall waterline and rock-to-sand join, prior beach regression, and race/recovery. Stage and future Asset Production decisions remain separate.

**Local Macro experience evidence:** Windows Chrome normal START (no development query) drove from track 350 through beach, lighthouse, rock approach, harbour, sand return and cliff entry; 7 active rivals, speed about 234–235 km/h in the port and 190 km/h at track 8431. All 25 one-second samples from track 6800 onward reported valid road and stream, with no hold or off-road in those samples. Restart returned to track 350 READY. The hook used ordinary throttle/brake/steer input, not seeks or free camera. The preview is a *playable review candidate*: the higher road and sand exit read clearly, but at 235 km/h the pier crane is briefly visible at the left edge and the rock lip still obscures part of the quay and basin. The Sail Bay sail silhouettes are not harbour evidence. Do not begin Composition on this basis. If owner also wants a longer port read, prefer reorienting the basin/outer arm into forward-left or a bounded road sightline correction on the same high plateau, before detailing art. Physical Pixel 8 performance and controller remain unverified.

### #72 Gate 2 revision — seaward headland, offshore sails

On the same high road, extend the connected, asymmetrical low shelves toward the sea (waterline about 90–120 m from the road center through the working bay instead of ~30–40 m). Put the working shore on the downstream side: a low quay (track ~7358–7511), breakwater with open mouth, three fishing proxies and a modest derrick at ~7469. The terrain and Ultra Water wet/dry bake share the profile and sea level. No change to the road line, guardrail, next cliff challenge, any global wave parameters or the accepted beach ground. Seeded scrub occurs in sparse, grounded groups on dry shelves, not in the splash zone. It remains whitebox rock, not production geology. In the active route only, the former five Sail Bay patrols now run off Kenting at track 5100/5310/5540/5780/6050, 179–231 m from the wet edge at patrol centers; historical mode patrols and unrelated fishing boats remain unchanged.

The revision obtains a recognizable working shore from normal chase across the approach and early harbour; eventually it crops left. Detailed geology reference and render-cost study is separate: use [Longkeng rocky coast](https://www.taiwan.nps.gov.tw/home/zh-tw/topic/18658.html) for raised, layered reefs and scrub on dry ledges, and [Houbihu working waterfront](https://www.taiwan.nps.gov.tw/home/zh-tw/attractions/21042.html) for shelter, entrance and working boats. Evaluate one 180–240 m slice: match shoreline/material/seed, compare coarse versus locally refined silhouettes first, then compare foliage independently. Batch repeated rock/scrub per spatial chunk; favor simple opaque silhouettes and close-only extra geometry. Compare fixed-speed chase visibility and warm/cold p95/p99 frame times, draw calls, triangles and streaming; Pixel 8 requires physical testing. Do not start Composition or DCC production from this draft.

### #72 Gate 2 revision 3 — larger basin and a visible exit lighthouse

Michael accepted the road line and height changes in the V2 review. Keep both, as well as the existing chase camera, Kenting lighthouse, sea level and five offshore sail patrols. The rocky blend starts at track 6800 instead of 6930; the quay begins around track 7017 instead of 7358, with the harbour still ending at track 7540. The new end headland supports a distinct white tapered lighthouse with a red lantern roof at track 7507 (HUD 7157). Its base samples the same dry terrain as the coast mesh, not the ocean plane.

The arm projects toward open water and encloses nine spaced fishing berths. Comparing the same world-XZ outline between breakwater inner edge, shore/quay wet face and the open mouth chord, minus outer apron, estimates about 3,189 m² for V2 versus 38,522 m² for V3. These are playable whitebox plan areas, not hydraulic or navigational engineering measurements. The field and shore bake share one profile; global waves, road, timing, and next cliff gate do not change. No Composition or asset production before Macro review.

### #72 Gate 2 revision 4 — faster rock slope, calmer basin, larger silhouettes

Keep the V3 harbour plan and road geometry. Hold the road shoulder constant, then drop the sea-facing rock face more quickly throughout the bay, retaining the dry pedestal only at the exit lighthouse headland. At track 7210, road Y≈25.70 and terrain 16 m left is Y≈24.31; by 39 m left it is about Y−0.13, with shared sea level Y−5. Keep nine moored fishing proxies; their 33–41 m hulls, decks and cabins now read larger than the 27–31 m offshore sails. Neither fleet is repositioned into the other's area.

The harbour exposure envelope fades in past the beach and out at the mouth and offshore. The existing Ultra Water pass reduces basin FFT amplitude to 0.24 and local shore wave contribution to 0.14 of baseline at full shelter. Foam and spray fade in the same geographic region, small ripples and sunset glare remain, and the offshore/bathing-beach baseline is unchanged. Reuse the actual approximately 31.7 m Kenting tower mesh at the port exit, with only a local red roof variant and terrain-footed base; the source beach tower is unchanged. This remains Macro, not polished materials or finished art acceptance.

### #72 Gate 3 — working-waterfront Composition candidate

Michael accepted V4 Macro; the pass locks its road, chase camera, rocky cut, port and pier location, nine berths, sheltered-water envelope and both lighthouses. Pace the actual chase view as **Kenting exit / rocky transition → arm and operating dock at first reveal → unloading sheds and boats → red-roof exit tower → descent and the existing cliff contest**. The first quay work zone (track 7043, HUD 6693) groups an ice shed, shaded apron and a few crates. Farther around the quay (track 7253, HUD 6903), an ochre crane and load pick up the second beat. Warm roof/neutral deck colors contrast with low cool hulls, light wheelhouses and clear gaps of sheltered water. Tower mesh, placement and profile remain the accepted V4 versions.

The candidate uses 20 extra elements in the existing static batch (+240 triangles and no additional draw batches), no new external assets, textures, lights or render passes. Model the near quay readable at road speed before adding detail down by the water. Do not exchange beach sailboats for work boats.

**Production handoff only, not authorization:** (1) test one real-looking rock/ledge slice and vegetation independently with the existing profiler before committing higher density; (2) make one batched low-poly work-fleet kit from two reusable trawler silhouettes with consistent waterline/scale, silhouette accents and lower-detail variants; (3) make reusable dock roof, working crane and delivery props with a shared palette/material budget. Keep the reused V4 lighthouse; no new lighthouse asset needed. Pixel 8 performance remains unverified. No Blender/DCC, new GLB, branch push or public deployment without a later decision.

### Pacific Coast timed-race candidate — 2026-11-27

Michael’s November 27 direction authorizes internal Macro and Composition review and local asset work. The driving line and the 14,200 m course stay on the accepted road. The following distances use **race HUD metres**. Add 350 m for a track station or the local ?at= development entry.

| HUD km | Chase-camera rhythm | Content and limits |
| --- | --- | --- |
| 0.00–2.30 | Learn the open sunset road, then bank into the first cut. | Low paddies and the courtyard hamlet precede a drying yard near 1.39. Oxidised sandstone noses and a gully punctuate 1.45–2.30. |
| 2.30–5.71 | Pass the planted edge and town, then see the sea and Kenting lighthouse around the bend. | At the approach, shallow rock ribs open through the old hillside below its crest. Retain the earlier beach, visitors, beacon and sunset direction. |
| 5.71–6.66 | See a continuous broken tidal platform between the lighthouse and fishing harbour. | Refit the accepted 950 m apron with the 5316 reduced CC0 scan and grouped bedrock. The sheltered harbour retains its original wave envelope. |
| 6.66–9.32 | Read moored boats, leave the harbour, then commit to the tighter coastal turns. | A twin-bench cut and eroded gullies occupy 7.85–8.78. A second packing yard marks the return to worked land near 9.31. |
| 9.32–12.60 | Recover speed over open coast; a pale grass-capped promontory introduces the next run of bends. | Coarse inland relief rises outside the verge through 10.42–11.37. Preserve the grass skyline and sight of the sea. |
| 12.60–14.20 | Darker shale, then a short view through a sea arch on the left of the technical return, followed by open finishing road. | The four headlands and the beach approach use the same terrain function for the worker and prop roots. The sea arch at 13.215 has a physical opening visible on approach around 13.05–13.12. |

The paired-colour shore pennants mark five extension lines. Sectors end at HUD km **2.120 / 4.310 / 6.810 / 8.990 / 11.650 / 14.200** and grant **53 / 47 / 54 / 48 / 58 / 55 seconds** respectively, starting with the grid. A run with seven rivals and regular traffic reached those lines at 38.9 / 73.6 / 112.5 / 147.2 / 189.6 / 230.0 s elapsed. The City clock handles interpolated crossings, timeout, a maximum six seconds carried into a sector and a maximum four seconds for beating unique rivals. A checkpoint save restores the remaining allowance. The City dial, rival identification and angle-sensitive barrier energy loss carry over. Coastal civilian models and the farm packing yard use original geometry.

Local asset work covers the coastal wagon, fish truck, drying yards, seventeen terrain-rooted outcrops, a reduced tidal-shelf scan, the return arch and their surface treatments. Ground and offshore water retain the existing Ultra Water simulation. Distant ridge silhouettes, several older house models and the fishing fleet remain at their previous detail levels. The preview does not simulate individual waves physically striking each new rock. Windows chase evidence and physical device results are recorded separately.

### 暮潮線計時與抵達

從起點站號 350 m 起跑，六段依序給 32、48、46、50、48、32 秒。各站沿用城市的餘秒上限與單次對手獎勵。終點站號 10,150 m 先鎖定正式用時，再沿既有路面自動煞停，兩側觀眾設於終點線後。成績顯示本次與先前最快紀錄，獨立於城際快線。

### 雙關抵達與配樂

城際快線在 7,110 m 鎖定時間，利用車站前既有路面煞停。兩關各自保存新紀錄；城市讀取舊最佳用時，保留舊存檔。兩關配樂各有四個十二小節編曲，同一音檔分區循環；通過場景邊界後在下一個小節換段。城市切點為高架市集、港灣大橋、百貨廣場；海岸為斜層岩鼻、墾丁海灣、藍脊切通。城市以最近的出勤救護車驅動一個立體聲警笛聲部。海岸教學保留一輛故障車，額外事故點數由 onboarding.json 設定。

### 暮潮線右岸與追車構圖

從起跑起算，首段農田以泵房、棚架和宅院出入口交代田界。山脊、岩肩與風口讓山腳在三處接近玩家，聚落和港區用退縮的理貨坪、網架與低矮院牆恢復較長視線。終點前保留車道兩側觀眾的空間。內陸遠坡沿較長一段路的平均走向展開，地表及植生採同一投影，避免回頭彎的路面法線在山腰折返。

兩關 Riviera 共用轉向、甩尾、六速動力、車身側傾與輪角、追車構圖及引擎、風切、輪胎聲。暮潮線沿自己的坡度、路寬與路線取樣，沿用 Saltlight Run 與海岸環境音。

### Saltlight Run: village sprint

The last levee opens into two traffic passes, around track 9.61–9.67 km and
9.85–9.90 km, through a shallow S. These are approximate encounters at a
quick race pace, not position-triggered spawns; ordinary civilian AI and the
seed can move the gaps. Players can stay on the throttle by looking through
the bends and passing in the open lane. No drift warning or mandatory braking.
The S returns to the original finish heading by track 9.93 km for ~220 m of
straight sightline to the gantry at track 10.15 km (race HUD 9.80 km), with no
new traffic placed at the gantry or in the braking/cheering area.

### Coast: authored drivable surface changes

Edit [the Coast road-surface bands](../../content/stages/coast/road-surfaces.json), using absolute road station meters (the public race starts at station 350). Keep bands sorted and non-overlapping. Each specifies a material, start/end, and blend length at both ends. Concrete bands also own their transverse joint spacing. Gaps use the existing worn asphalt. Multiple bands can reuse either supported material.

The shader, tire dust, rolling sound and chassis feedback are driven from the same data. Gravel with `entry: "pavement-end"` loses paint before a staggered, chipped seal edge. The flower-side farm lane continues past the finish and the generated runout, so it does not snap back to asphalt. A timber rail and planted earth swale replace highway infrastructure. Loose gravel lowers lateral grip in the orchard S without capping speed or changing grade and clocks. Player, rivals and the incident/civilian fleet use the same surface-motion response.

Edit [the farm puddles](../../content/stages/coast/farm-puddles.json) in absolute road metres. Thirteen individually shaped shallow pockets run across eleven stretches, including a small rut on either side of the finish stripe in distance. The timing stripe and the final stop remain clear of standing water; the second rut is placed on the slowing car’s path. Damp, mottled gravel connects them without forming standing water across the drivable width. The asphalt approach is separately authored in rainApproach: its three film puddles reflect the sky, but do not cut road geometry, compress suspension or trigger heavy spray. The original three alternate left, right, left. On the flower-field sunset bend, two biased-left pockets sit where the chase mirror ray crosses the turn-in and ordinary wheel lines can reach them. The two later parallel ruts sit astride the road center. Each pair shares a tessellated strip with a dry divider. The first pair can catch the sunset disc on the normal chase line, and local scenery remains visible in the reflections. Water lies level below the spill rims. Each pocket leaves a dry bypass on the opposite side. The tire-rut outlines taper longitudinally to pointed ends. A broad, smooth terrain blend merges the shallow cuts into the road on both sides; the material feathers standing water into the irregular damp apron while retaining a clear mirror core. Seven offline cubemaps provide Fresnel-weighted reflection: four existing 384-square probes and three 192-square probes for secondary farm and finish pools. Nearby pockets share captures. The shallow asphalt uses the same authored sky radiance directly, with no extra cube texture. The material uses a view-dependent reflection vector with box-projected local geometry and an unwarped distant dusk sky. No reflection pass runs during play. The same shapes inform wheel contact and ballistic spray. The spray throws a broad outward fan with a brief launch ribbon from the wet wheel plus a far-side rebound, using one bounded particle batch. Tessellated road retains gravel on wet edges and a few exposed stones in the basins. Re-bake the committed assets after moving probes or surrounding scenery: node scripts/bake-coast-farm-probes.mjs http://127.0.0.1:5173.

### Coastal Highway finish festival

The Coast ends at a sunset lookout instead of another packed square. A small
local gathering sees the racer through the gate; the farm road goes on,
while the automatic stop opens the view over the timber deck and water. The
six warm fireworks read as a farewell; they start after the gate and reset
on replay. A gentle camera turn is disabled with reduced motion. The gate,
finish timing and arrival path remain intact.

### City Expressway finish plaza

The 7.110 km timing gate now leads into an open-air station festival rather
than a station façade across the road. Bunting and cheering groups introduce
the square at the gate; the asphalt braking lane ends beyond the maximum
50 m arrival path and faces a low barrier. The paved, walled courtyard
continues behind that buffer with market tents, an open bandstand and a
Ferris wheel. Both spectator rows and the people by the stage stay out of the
braking lane. City timing, scoring, traffic and Coast finish are unchanged.
