// A `npm run sim` worker thread: plays the matches it's given and sends back their records.
import { parentPort, workerData } from 'node:worker_threads';
import { playFarming } from './simFarming.js';
import { playNovice } from './simNovice.js';
import { playScores } from './simScores.js';
import { playMatch, playVariety } from './simMatch.js';

const { jobs, maxTicks } = workerData;
const play = (job) =>
  job.scores
    ? playScores(job)
    : job.novice
      ? playNovice(job, maxTicks)
      : job.farming
        ? playFarming(job, maxTicks)
        : job.variety
          ? playVariety(job, maxTicks)
          : playMatch(job, maxTicks);
parentPort.postMessage(jobs.map(play));
