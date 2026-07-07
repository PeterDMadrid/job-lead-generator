export interface JobPosting {
  id: string;          // stable dedupe key, e.g. `${source}:${url}`
  source: string;
  title: string;
  company: string;
  url: string;
  description: string;
  location: string;    // best-effort, "Unspecified" if not extractable
  posted_at: string;   // ISO string
}

export interface ScoreResult {
  score: number;            // 0-100
  matched_skills: string[];
  gaps: string[];
  reasoning: string;
}
