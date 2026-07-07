import "dotenv/config";
import { fetchRemoteOK } from "./sources/remoteok";
import { fetchWWR } from "./sources/wwr";
import { fetchHN } from "./sources/hn";
import { isDevJob } from "./filter";
import { JobPosting } from "./types";

async function main() {
  console.log("Fetching sources (dry run, nothing written to DB)...\n");

  const results = await Promise.allSettled([fetchRemoteOK(), fetchWWR(), fetchHN()]);
  const labels = ["RemoteOK", "WeWorkRemotely", "HN Who is Hiring"];

  let allJobs: JobPosting[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") {
      console.log(`  ${labels[i]}: ${r.value.length} fetched`);
      allJobs = allJobs.concat(r.value);
    } else {
      console.error(`  ${labels[i]} FAILED: ${r.reason}`);
    }
  });

  const kept = allJobs.filter(isDevJob);
  const dropped = allJobs.filter((j) => !isDevJob(j));

  console.log(`\nTotal: ${allJobs.length}  |  Kept: ${kept.length}  |  Dropped: ${dropped.length}\n`);

  console.log("--- Sample KEPT (should all look like dev roles) ---");
  kept.slice(0, 20).forEach((j) => console.log(`  [${j.source}] ${j.title} @ ${j.company}`));

  console.log("\n--- Sample DROPPED (should all look non-dev) ---");
  dropped.slice(0, 20).forEach((j) => console.log(`  [${j.source}] ${j.title} @ ${j.company}`));

  console.log("\nIf KEPT has non-dev noise or DROPPED has real dev roles, tune INCLUDE_KEYWORDS / EXCLUDE_KEYWORDS in src/filter.ts before running npm start.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
