import Parser from "rss-parser";
import { JobPosting } from "../types";
import { guessLocation } from "../location";

const parser = new Parser();
const FEED_URL = "https://weworkremotely.com/categories/remote-programming-jobs.rss";

export async function fetchWWR(): Promise<JobPosting[]> {
  const feed = await parser.parseURL(FEED_URL);

  return (feed.items ?? []).map((item): JobPosting => {
    // WWR titles are formatted "Company: Job Title"
    const [company, ...rest] = (item.title ?? "unknown: unknown").split(":");
    const description = (item.contentSnippet ?? item.content ?? "").slice(0, 4000);
    return {
      id: `wwr:${item.link}`,
      source: "WeWorkRemotely",
      title: rest.join(":").trim() || item.title || "unknown",
      company: company.trim(),
      url: item.link ?? "",
      description,
      location: guessLocation(`${item.title ?? ""} ${description}`),
      posted_at: item.isoDate ?? new Date().toISOString(),
    };
  });
}
