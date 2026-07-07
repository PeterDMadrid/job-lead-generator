import axios from "axios";
import { JobPosting } from "../types";

// RemoteOK's first array element is a legal/meta notice, not a job. Skip it.
export async function fetchRemoteOK(): Promise<JobPosting[]> {
  const { data } = await axios.get("https://remoteok.com/api", {
    headers: { "User-Agent": "leadgen-personal-tool" },
  });

  if (!Array.isArray(data)) return [];

  return data
    .filter((item: any) => item.id && item.position)
    .map((item: any): JobPosting => ({
      id: `remoteok:${item.id}`,
      source: "RemoteOK",
      title: item.position,
      company: item.company ?? "unknown",
      url: item.url ?? `https://remoteok.com/l/${item.id}`,
      description: (item.description ?? "").slice(0, 4000),
      location: (item.location && String(item.location).trim()) || "Worldwide",
      posted_at: item.date ?? new Date().toISOString(),
    }));
}
