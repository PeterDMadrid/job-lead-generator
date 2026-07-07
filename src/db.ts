import Database from "better-sqlite3";
import path from "path";
import { JobPosting, ScoreResult } from "./types";

const db = new Database(path.join(__dirname, "..", "leadgen.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    title TEXT NOT NULL,
    company TEXT,
    url TEXT NOT NULL,
    description TEXT,
    location TEXT,
    posted_at TEXT,
    score INTEGER,
    matched_skills TEXT,
    gaps TEXT,
    reasoning TEXT,
    scored_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// Migration-safe: adds `location` to a leadgen.db created before this column existed.
try {
  db.exec(`ALTER TABLE jobs ADD COLUMN location TEXT`);
} catch {
  // column already exists, ignore
}

const insertStmt = db.prepare(`
  INSERT OR IGNORE INTO jobs (id, source, title, company, url, description, location, posted_at)
  VALUES (@id, @source, @title, @company, @url, @description, @location, @posted_at)
`);

export function insertJobs(jobs: JobPosting[]): number {
  const tx = db.transaction((rows: JobPosting[]) => {
    let inserted = 0;
    for (const row of rows) {
      const result = insertStmt.run(row);
      if (result.changes > 0) inserted++;
    }
    return inserted;
  });
  return tx(jobs);
}

export function getUnscoredJobs(limit = 50): JobPosting[] {
  return db
    .prepare(`SELECT id, source, title, company, url, description, location, posted_at FROM jobs WHERE score IS NULL LIMIT ?`)
    .all(limit) as JobPosting[];
}

const updateScoreStmt = db.prepare(`
  UPDATE jobs
  SET score = @score, matched_skills = @matched_skills, gaps = @gaps,
      reasoning = @reasoning, scored_at = datetime('now')
  WHERE id = @id
`);

export function saveScore(id: string, result: ScoreResult) {
  updateScoreStmt.run({
    id,
    score: result.score,
    matched_skills: JSON.stringify(result.matched_skills),
    gaps: JSON.stringify(result.gaps),
    reasoning: result.reasoning,
  });
}

export function getTopScored(limit = 20) {
  return db
    .prepare(`
      SELECT title, company, url, source, score, matched_skills, gaps
      FROM jobs
      WHERE score IS NOT NULL
      ORDER BY score DESC
      LIMIT ?
    `)
    .all(limit);
}

export interface JobFilterOptions {
  source?: string;
  location?: string;
  minScore?: number;
  days?: number;       // posted within last N days
  search?: string;      // matches title or company
  sortBy?: "score" | "date";
  limit?: number;
}

export function getFilteredJobs(opts: JobFilterOptions) {
  const clauses: string[] = ["score IS NOT NULL"];
  const params: Record<string, any> = {};

  if (opts.source) {
    clauses.push("source = @source");
    params.source = opts.source;
  }
  if (opts.location) {
    clauses.push("location = @location");
    params.location = opts.location;
  }
  if (opts.minScore !== undefined) {
    clauses.push("score >= @minScore");
    params.minScore = opts.minScore;
  }
  if (opts.days !== undefined) {
    clauses.push("datetime(posted_at) >= datetime('now', @daysAgo)");
    params.daysAgo = `-${Math.max(0, opts.days)} days`;
  }
  if (opts.search) {
    clauses.push("(title LIKE @search OR company LIKE @search)");
    params.search = `%${opts.search}%`;
  }

  const orderBy = opts.sortBy === "date" ? "posted_at DESC" : "score DESC";
  const limit = Math.min(Math.max(opts.limit ?? 100, 1), 500);

  const sql = `
    SELECT id, source, title, company, url, location, posted_at, score, matched_skills, gaps, reasoning
    FROM jobs
    WHERE ${clauses.join(" AND ")}
    ORDER BY ${orderBy}
    LIMIT ${limit}
  `;

  return db.prepare(sql).all(params);
}

export function getMeta() {
  const sources = (db.prepare(`SELECT DISTINCT source FROM jobs WHERE score IS NOT NULL ORDER BY source`).all() as any[])
    .map((r) => r.source);
  const locations = (db.prepare(`SELECT DISTINCT location FROM jobs WHERE score IS NOT NULL AND location IS NOT NULL ORDER BY location`).all() as any[])
    .map((r) => r.location);
  const total = (db.prepare(`SELECT COUNT(*) as c FROM jobs WHERE score IS NOT NULL`).get() as any).c;

  return { sources, locations, total };
}

export default db;
