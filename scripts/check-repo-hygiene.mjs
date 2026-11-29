import { execFileSync } from 'node:child_process';

// Deliberate historical control/mobile provenance only. Do not add new raw output.
const retainedEvidence = new Set([
  "docs/evidence/racing-r01-mobile-navigation/lan-landscape-first-tap.png",
  "docs/evidence/racing-r01-mobile-navigation/landscape-menu-after-finish.png",
  "docs/evidence/racing-r01-mobile-navigation/mobile-ready.png",
  "docs/evidence/racing-r01-mobile-navigation/pause-menu.png",
  "docs/evidence/racing-r01-mobile-navigation/pause-settings.png",
  "docs/evidence/racing-r01-mobile-navigation/recover-portrait.png",
  "docs/evidence/racing-r01/boot.png",
  "docs/evidence/racing-r01/menu-canyon.png",
  "docs/evidence/racing-r01/menu-coast.png",
  "docs/evidence/racing-r01/menu-pixel8-landscape.png",
  "docs/evidence/racing-r01/menu-portrait.png",
  "docs/evidence/racing-r01/results.png",
  "docs/evidence/racing-r01/stage-loading.png",
  "docs/evidence/racing-r02/coast-race.png",
  "docs/evidence/racing-r02/desktop-fps.json",
  "docs/evidence/racing-r02/race-results.png",
  "docs/evidence/racing-r02/remote-rival-debug.png",
  "docs/evidence/racing-r02/rival-contact.png",
  "docs/evidence/racing-r02/starting-grid.png"
]);
const forbiddenPath = /^(?:test-results|playwright-report|coverage|converage|captures|dist|node_modules|\.cache|\.local)\/|^art-prototype\/output\/|(?:^|\/)\.vite\//i;
const forbiddenFile = /(?:\.log|\.tmp|\.tsbuildinfo|\.cpuprofile|\.heapsnapshot|\.local\.ts)$/i;
const files = execFileSync('git', ['ls-files','-z'], {encoding:'utf8'}).split('\0').filter(Boolean);
const violations = files.filter(p => (p.startsWith('docs/evidence/') && !retainedEvidence.has(p)) || forbiddenPath.test(p) || forbiddenFile.test(p));
if (violations.length) {
 console.error('Tracked generated output; remove it from the index:\n' + violations.join('\n'));
 process.exitCode = 1;
} else console.log('Repository hygiene: no tracked transient output outside documented historical provenance.');
