import { describe, expect, it } from 'vitest';
import { SIM } from '../../scripts/simConfig.js';
import { farmingChecks, farmingJobsFor, playFarming, summarizeFarming } from '../../scripts/simFarming.js';

// A short `npm run sim -- --farming`: stalling against rival1 must score less than finishing, earn
// less per minute, and always end before the cutoff.

describe('no farming', () => {
  it('scores stalling below finishing', { timeout: 240000 }, () => {
    const jobs = farmingJobsFor({ matches: SIM.farming.quickMatches, seed: 1 });
    const records = jobs.map((job) => playFarming(job, SIM.maxTicks));
    const results = farmingChecks(summarizeFarming(records));
    for (const { name, passed, detail } of results) expect(passed, `${name}: ${detail}`).toBe(true);
  });
});
