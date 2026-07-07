import { JobPosting } from "./types";

// Allowlist: must match at least one to be considered.
const INCLUDE_KEYWORDS = [
  "software", "developer", "engineer", "engineering", "programmer",
  "php", "laravel", "vue", "javascript", "typescript", "node", "nodejs",
  "react", "next.js", "nextjs", "python", "django", "backend", "back-end",
  "frontend", "front-end", "full stack", "fullstack", "full-stack",
  "web dev", "sql", "rest api", "api developer", ".net", "asp.net",
  "ruby", "rails", "golang", "devops", "sre", "cloud engineer",
  "data engineer", "mobile dev", "ios dev", "android dev", "ml engineer",
  "machine learning engineer",
];

// Blocklist: overrides the allowlist even on a keyword hit.
// Mainly catches "engineer" false positives (civil, sales, field, etc).
const EXCLUDE_KEYWORDS = [
  "sales engineer", "field engineer", "civil engineer", "mechanical engineer",
  "electrical engineer", "structural engineer", "chemical engineer",
  "hvac", "construction", "inspector", "nurse", "driver", "warehouse",
  "healthcare", "clinical", "physician", "legal", "juridique", "attorney",
  "paralegal", "accountant", "bookkeeper", "marketing", "recruiter",
  "hr manager", "human resources", "customer service", "support agent",
  "sales representative", "real estate", "operations supervisor",
];

function normalize(s: string): string {
  return s.toLowerCase();
}

export function isDevJob(job: JobPosting): boolean {
  const haystack = normalize(`${job.title} ${job.description}`);

  if (EXCLUDE_KEYWORDS.some((kw) => haystack.includes(kw))) return false;
  return INCLUDE_KEYWORDS.some((kw) => haystack.includes(kw));
}
