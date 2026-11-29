import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const packageFile = new URL('../package.json', import.meta.url);
const lockFile = new URL('../package-lock.json', import.meta.url);
const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
const parts = value => {
 const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(value);
 if (!match) throw new Error('Expected a plain X.Y.Z game version: ' + value);
 return match.slice(1).map(BigInt);
};

try {
 const [baseRef, ...extra] = process.argv.slice(2);
 if (extra.length) throw new Error('Usage: npm run version:check -- [previous-version-git-ref]');
 const version = readJson(packageFile).version;
 const current = parts(version);
 const lock = readJson(lockFile);
 if (lock.version !== version || lock.packages?.['']?.version !== version)
  throw new Error('package.json and package-lock.json game versions disagree.');
 if (baseRef) {
  const revision = execFileSync('git', ['rev-parse','--verify','--end-of-options',baseRef+'^{commit}'],
   {encoding:'utf8', stdio:['ignore','pipe','pipe']}).trim();
  const previous = JSON.parse(execFileSync('git', ['show',revision+':package.json'], {encoding:'utf8'})).version;
  const prior = parts(previous);
  const firstDifference = current.findIndex((value, index) => value !== prior[index]);
  if (firstDifference < 0 || current[firstDifference] < prior[firstDifference])
   throw new Error('Game update must advance its version (previous '+previous+', candidate '+version+').');
 }
 console.log('Game version '+version+' verified'+(baseRef?' against '+baseRef:'')+'.');
} catch (error) {
 console.error(error.message);
 process.exitCode = 1;
}
