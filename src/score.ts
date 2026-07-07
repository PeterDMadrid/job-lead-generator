import axios from "axios";
import fs from "fs";
import path from "path";
import { JobPosting, ScoreResult } from "./types";

const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434/api/generate";
const MODEL_NAME = process.env.OLLAMA_MODEL ?? "qwen3:8b";

const RESUME_PATH = path.join(__dirname, "..", "resume.md");

function loadResume(): string {
  if (!fs.existsSync(RESUME_PATH)) {
    throw new Error(`resume.md not found at ${RESUME_PATH}. Paste your resume text there first.`);
  }
  return fs.readFileSync(RESUME_PATH, "utf-8");
}

const SYSTEM_PROMPT =
  "You score how well a candidate's resume fits a job posting. " +
  "Respond with ONLY valid JSON, no markdown fences, no preamble, no reasoning trace. " +
  'Schema: {"score": number 0-100, "matched_skills": string[], "gaps": string[], "reasoning": string (1-2 sentences)}';

export async function scoreJob(job: JobPosting): Promise<ScoreResult> {
  const resume = loadResume();

  // /no_think disables Qwen3's reasoning trace so output is clean JSON only.
  const prompt =
    `${SYSTEM_PROMPT}\n\nRESUME:\n${resume}\n\nJOB POSTING:\nTitle: ${job.title}\nCompany: ${job.company}\nDescription: ${job.description}\n\n/no_think`;

  const { data } = await axios.post(OLLAMA_URL, {
    model: MODEL_NAME,
    prompt,
    stream: false,
    format: "json",
  });

  const raw = stripThinking(data.response ?? "{}");

  try {
    return JSON.parse(raw);
  } catch {
    return { score: 0, matched_skills: [], gaps: [], reasoning: "parse_error: " + raw.slice(0, 200) };
  }
}

// Defensive: strip <think>...</think> even if /no_think doesn't fully suppress it.
function stripThinking(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

// Local model, no external rate limit. Small delay just to avoid pegging
// your machine's CPU/RAM back-to-back on every call. Lower if it handles it fine.
export function rateLimitDelayMs(): number {
  return Number(process.env.OLLAMA_DELAY_MS ?? 500);
}
