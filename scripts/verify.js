// `npm run verify -- run.json`: replays a run record in Node, recomputing the rivals' inputs, every
// match's points and bonus, and the run score. Exits 0 when the record matches, 1 otherwise.
import { readFileSync } from 'node:fs';
import { verifyRecord } from '../src/run/verify.js';

const file = process.argv[2];
if (!file) {
  console.error('Usage: npm run verify -- <run.json>');
  process.exit(1);
}

let record;
try {
  record = JSON.parse(readFileSync(file, 'utf8'));
  // A stored test run wraps its record with the rulesVersion it was made with.
  if (record && typeof record === 'object' && 'record' in record) record = record.record;
} catch (error) {
  console.error(`Can't read ${file}: ${/** @type {Error} */ (error).message}`);
  process.exit(1);
}

const { mode, seed, gameVersion, rulesVersion } = record ?? {};
console.log(`${file}: ${mode} run, seed ${seed}, game ${gameVersion}, rulesVersion ${rulesVersion}`);
// Progress shows only in a terminal, where it can be overwritten.
const tty = process.stdout.isTTY;
const verified = verifyRecord(record, {
  onMatch: (index, count) => tty && process.stdout.write(`  replaying match ${index + 1} of ${count}...\r`),
});
if (tty) process.stdout.write(`${' '.repeat(40)}\r`);
for (const [i, m] of verified.matches.entries()) {
  const who = m.rival === null ? 'endless' : `lap ${m.lap} rival ${m.rival}`;
  const bonus = m.bonus.speed + m.bonus.clean;
  console.log(
    `  ${i + 1}. ${who}: ${m.outcome}, ${m.ticks} ticks, ${m.points} points + ${m.gunkPoints} gunk + ${bonus} bonus (speed ${m.bonus.speed}, clean ${m.bonus.clean})`,
  );
}
if (verified.ok) {
  console.log(`Verified: score ${verified.score}, ending ${record.end}.`);
} else {
  console.error(`Not verified: ${verified.difference}`);
  process.exit(1);
}
