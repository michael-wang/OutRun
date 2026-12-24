# Wild Ridge streaming defaults

## Current 12 km route · v0.12.95

The [race entry](../src/wild-ridge-h1/race.ts) builds the complete H3 road before enabling throttle. Seven small warm-up draws cover distinct views. Practice jumps reuse the scene, while exit and load failure release the renderer and the scene. The roster is bounded and actor visibility follows local distance. Desktop results do not establish mobile performance. See the [race notes](route/wild-ridge-race.md).

The production filter skips the archived wild-ridge-integrated directory and wild-ridge-regions.glb. Keep those assets in source for local rollback. The staged A5 settings below describe that earlier route only.

## Historical local packaging changes after v0.12.2

[Vite](../vite.config.ts) omits 15 superseded Wild Ridge files from production output before the service worker lists on-demand assets. The development server still has the source files. The reduction is 176,491,868 bytes of build output. The ride downloads only the sections requested.

| Area | Production asset |
| --- | --- |
| Route | Integrated road in place of the old full map |
| Ranch | `A5-ranch-road-only.glb` |
| Ford | `ford-native-final-v1.glb` |
| Cedar | `cedar-stock-native-v1.glb` |
| Crest | `crest-landscape-v1.glb` |
| Joints | `joints-landscape-v1.glb` |

Retain both Tea paths. The [staged and batch loaders](../src/mountain/integrated-world.ts) choose different Tea files and call the same ranch road assembly at different times. When changing the production profile, check the build filter against both paths and test saved races at all four checkpoints.

[Dawn fog](../src/mountain/wr-dawn.ts) wraps a shared material once per trip and restores its original shader hooks when the stage closes. [The browser regression](../tests/production-recovery.spec.ts) enters the stage twice in one tab to catch shader compilation errors on return.

## Original staged rollout

v0.12.0 production builds use the accepted staged road and scenery paths without query parameters or special commands. Stage art packets are copied as static runtime assets; the service worker does not preload the later Wild Ridge sections. Test fixtures and alternate takeovers are not exposed in normal builds. The source basis is 571c604ec03f46e3473b308e73987b65c306ff12; the runtime files are verified against the owner playtest artifact.
