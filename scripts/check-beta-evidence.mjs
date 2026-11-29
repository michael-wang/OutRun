import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const receipt = 'docs/releases/beta-evidence.json';
const fail = message => { throw new Error(message); };
const require = (test, message) => { if (!test) fail(message); };
const git = (...args) => execFileSync('git', args);
const url = s => { try { return new URL(s).protocol === 'https:'; } catch { return false; } };
function fingerprint() {
 const entries = git('ls-tree', '-r', '-z', 'HEAD').toString('utf8').split('\0');
 return createHash('sha256').update(entries.filter(s => s && s.slice(s.indexOf('\t') + 1) !== receipt).join('\0') + '\0').digest('hex');
}
try {
 const mode = process.argv[2];
 require(['closed','open','fingerprint'].includes(mode), 'usage: node scripts/check-beta-evidence.mjs closed|open|fingerprint');
 const sourceDigest = fingerprint();
 if (mode === 'fingerprint') console.log(sourceDigest);
 else {
  const get = name => JSON.parse(git('show', 'HEAD:' + name));
  const e = get(receipt);
  require(e.version === get('package.json').version, 'candidate version mismatch');
  require(e.channel === mode, 'release channel mismatch');
  require(e.sourceDigest === sourceDigest, 'tested source fingerprint mismatch');
  for (const key of ['ownerApproval','rights','rollback']) require(url(e[key]), key + ' requires an HTTPS evidence reference');
  require(mode !== 'closed' || url(e.accessControl), 'closed beta requires access-control evidence');
  if (e.ownerPlaytest !== undefined) {
   require(e.ownerPlaytest?.decision === 'accepted' && typeof e.ownerPlaytest.notes === 'string' && e.ownerPlaytest.notes.trim().length > 0, 'owner playtest requires explicit acceptance and truthful notes');
  } else for (const device of ['pixel8','xperia10vi']) for (const track of ['coast','city']) {
   const q = e.runs?.[device]?.[track];
   require(q?.load === 'pass' && q?.start === 'pass' && q?.fps === 'pass' && q?.pwa === 'pass' && url(q?.evidence), device + '/' + track + ' requires passing load, start, FPS and PWA with evidence');
  }
  console.log(mode + ' beta evidence recorded for ' + e.version + ' ' + sourceDigest);
 }
} catch (err) {
 console.error('BETA RELEASE BLOCKED: ' + err.message + ' (see docs/BETA_RELEASE_RUNBOOK.md)');
 process.exitCode = 1;
}
