import axios from "axios";
import { JobPosting } from "../types";
import { guessLocation } from "../location";

// Finds the latest monthly "Ask HN: Who is hiring?" thread, then pulls its
// top-level comments as individual job postings.
export async function fetchHN(): Promise<JobPosting[]> {
  const searchRes = await axios.get("https://hn.algolia.com/api/v1/search_by_date", {
    params: {
      tags: "story,author_whoishiring",
      query: "Who is hiring",
    },
  });

  const thread = searchRes.data?.hits?.find((h: any) =>
    (h.title ?? "").toLowerCase().startsWith("ask hn: who is hiring")
  );
  if (!thread) return [];

  const itemRes = await axios.get(`https://hn.algolia.com/api/v1/items/${thread.objectID}`);
  const children = itemRes.data?.children ?? [];

  return children
    .filter((c: any) => c.text && !c.deleted && !c.dead)
    .map((c: any): JobPosting => {
      const text = stripHtml(c.text);
      return {
        id: `hn:${c.id}`,
        source: "HN Who is Hiring",
        title: text.split("\n")[0].slice(0, 120),
        company: "see posting",
        url: `https://news.ycombinator.com/item?id=${c.id}`,
        description: text.slice(0, 4000),
        location: guessLocation(text),
        posted_at: c.created_at ?? new Date().toISOString(),
      };
    });
}

function stripHtml(html: string): string {
  return html
    .replace(/<p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&quot;/g, '"')
    .trim();
}
