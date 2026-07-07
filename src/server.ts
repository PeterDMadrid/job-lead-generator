import "dotenv/config";
import express from "express";
import path from "path";
import { getFilteredJobs, getMeta } from "./db";

const app = express();
const PORT = Number(process.env.UI_PORT ?? 4000);

app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/api/jobs", (req, res) => {
  const { source, location, minScore, days, search, sortBy } = req.query;

  const jobs = getFilteredJobs({
    source: source ? String(source) : undefined,
    location: location ? String(location) : undefined,
    minScore: minScore !== undefined ? Number(minScore) : undefined,
    days: days !== undefined ? Number(days) : undefined,
    search: search ? String(search) : undefined,
    sortBy: sortBy === "date" ? "date" : "score",
    limit: 200,
  });

  const parsed = (jobs as any[]).map((j) => ({
    ...j,
    matched_skills: safeParseArray(j.matched_skills),
    gaps: safeParseArray(j.gaps),
  }));

  res.json(parsed);
});

app.get("/api/meta", (_req, res) => {
  res.json(getMeta());
});

function safeParseArray(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

app.listen(PORT, () => {
  console.log(`UI running at http://localhost:${PORT}`);
});
