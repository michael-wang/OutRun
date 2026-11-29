# Option B default — private preview

The approved Option B body is loaded automatically in either stage of a private preview before START. The main menu has no vehicle selector or shortcut. Both stages use the model’s two exhaust sockets for upshift FX. The shared loader changes visuals only: player controls, collision envelope, tire pivots and radius, stable occupants and race rules are unchanged. Unavailable or invalid Option B art leaves the original visible and displays a fallback notice. The current packaging implementation is project-owned and may be revised under the owner decision in the release runbook; the approved car must not be silently replaced.

Stage the owner's approved runtime body in ignored `.local/option-b.glb`. Required SHA256: `01152cd6c938c2bf3298ba3ec18abcc1228e99db0ecae9f1f07a86a48ce6ab00` (545876 bytes). Preserved editable G3 source hash: `a990cfcd6d71d61952a400a5d17d7539eeab412c7d374dc3d3d7b6a483948a39`. Source files/reference images are not repository deliverables.

PowerShell, private local preview only:

```powershell
$env:OUTRUN_PRIVATE_PREVIEW='1'
npm run verify:dev
npm run preview -- --port 5186 --strictPort
```

Private build emits the approved body to a content-hashed runtime path, verifies the source hash and includes it and the approved character assets in the service-worker precache. Runtime checks body integrity before parsing. Failed public packaging is deliberate: **GLOBAL RELEASE BLOCKED — LICENSE**. The private environment flag is not a rights waiver or distribution authorization. Existing Hunyuan output territory restrictions remain. The owner has acknowledged the disclosed risk for the intended GitHub Pages beta; this settles the internal risk decision, not global rights. Follow the current runbook for scope-specific constraints and any authorized packaging revision. Do not publish private dist or runtime/source binaries.

For the owner-approved Taiwan-only, noncommercial friends-and-family beta, follow the [beta release runbook](BETA_RELEASE_RUNBOOK.md#2-授權與兩賽道車體). Existing terms can cover that limited scope without a separate permission request. This does not authorize the current private-preview build for distribution: it still needs an independently gated beta deployment path; public Pages remain out of scope.

Loopback dev and production-preview were tested in Chrome: default, explicit classic, missing/malformed fallback, offline reload, controlled SW revision activation/cache-miss repair, camera orbit/L3, vehicle and race recovery. Browser gamepad mocks are not physical-pad evidence. LAN/device secure-context PWA and Pixel 8 remain unverified; no firewall/security changes were made. A new arbitrary asset needs a new reviewed hash/configuration, not renaming under the existing digest.
