import "dotenv/config";
import { fetchRemoteOK } from "./sources/remoteok";
import { fetchWWR } from "./sources/wwr";
import { fetchHN } from "./sources/hn";
import { insertJobs, getUnscoredJobs, saveScore, getTopScored } from "./db";
import { isDevJob } from "./filter";
import { scoreJob, rateLimitDelayMs } from "./score";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const SCORE_LIMIT_PER_RUN = Number(process.env.SCORE_LIMIT_PER_RUN ?? 30);

async function main() {
  console.log("Fetching sources...");

  const results = await Promise.allSettled([fetchRemoteOK(), fetchWWR(), fetchHN()]);

  let allJobs: Awaited<ReturnType<typeof fetchRemoteOK>> = [];
  const labels = ["RemoteOK", "WeWorkRemotely", "HN Who is Hiring"];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") {
      console.log(`  ${labels[i]}: ${r.value.length} postings`);
      allJobs = allJobs.concat(r.value);
    } else {
      console.error(`  ${labels[i]} FAILED: ${r.reason}`);
    }
  });

  const devJobs = allJobs.filter(isDevJob);
  console.log(`Filtered to ${devJobs.length} dev-relevant jobs (dropped ${allJobs.length - devJobs.length} non-dev).`);

  const inserted = insertJobs(devJobs);
  console.log(`Inserted ${inserted} new jobs (${devJobs.length - inserted} already known).`);

  const unscored = getUnscoredJobs(SCORE_LIMIT_PER_RUN);
  console.log(`Scoring ${unscored.length} unscored jobs (limit ${SCORE_LIMIT_PER_RUN}/run)...`);

  const delay = rateLimitDelayMs();
  for (const job of unscored) {
    try {
      const result = await scoreJob(job);
      saveScore(job.id, result);
      console.log(`  [${result.score}] ${job.title} @ ${job.company}`);
    } catch (err: any) {
      console.error(`  FAILED scoring ${job.id}: ${err.message}`);
    }
    await sleep(delay);
  }

  console.log("\nTop matches so far:\n");
  const top = getTopScored(15);
  for (const row of top as any[]) {
    console.log(`${row.score}  ${row.title} @ ${row.company}  [${row.source}]\n   ${row.url}\n`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
