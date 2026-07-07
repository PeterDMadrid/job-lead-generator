# leadgen

Scrapes job postings (RemoteOK, WeWorkRemotely, HN Who is Hiring) into SQLite,
scores each against your resume via Claude, prints a ranked digest.

## Setup

```bash
npm install
cp .env.example .env
```

Requires Ollama running locally with `qwen3:8b` pulled (`ollama pull qwen3:8b`). Ollama's server auto-starts on Windows install — confirm it's up at http://localhost:11434 before running.

Replace the content of `resume.md` with your actual resume text.

## Run

Verify the filter first — dry run, fetches sources but writes nothing:

```bash
npm run test:filter
```

Check the KEPT list is actually dev roles and DROPPED isn't accidentally eating real matches. Tune `INCLUDE_KEYWORDS` / `EXCLUDE_KEYWORDS` in `src/filter.ts` if not.

Then run the real thing:

```bash
npm start
```

First run: scrapes all 3 sources, inserts new jobs into `leadgen.db`, scores
up to `SCORE_LIMIT_PER_RUN` (default 30) unscored jobs, prints top matches.

Re-running only scores newly-added jobs — already-scored jobs are skipped.

## Web UI

```bash
npm run ui
```

Opens an API + static server at http://localhost:4000. Filter by search text, source, location, date posted, and minimum score; sort by score or date. Location is best-effort — extracted from RemoteOK's structured field where available, regex-guessed from free text on WWR/HN otherwise. Expect a fair number of "Unspecified".

## Notes

- `leadgen.db` is a plain SQLite file, inspect with `sqlite3 leadgen.db "select title, score from jobs order by score desc limit 20;"`
- Network to remoteok.com / weworkremotely.com / hn.algolia.com is required — untested in the sandbox that built this (egress allowlist blocks those hosts there), verify locally.
- No cron/email wired up yet — that's the next step once this loop is verified.
- Scoring runs against local Ollama (`qwen3:8b`) — free, no rate limit, but **local-only**. This won't run on the 1.9Gi EC2 box; when you get to automating this on a server, either switch the scorer back to a cloud API or keep scoring as a manual/scheduled step on your own machine.
- If scoring is slow or your machine chokes, drop to a smaller model (`qwen3:4b`) via `OLLAMA_MODEL` in `.env` — lower quality, much lighter.
- If JSON parsing fails often, check raw output for leaked `<think>` reasoning traces not caught by the strip regex — Qwen3's `/no_think` isn't 100% reliable across versions.
