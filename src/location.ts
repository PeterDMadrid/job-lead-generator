const PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: "Remote (Worldwide)", re: /\b(worldwide|anywhere|remote[-\s]?first|fully remote)\b/i },
  { label: "Remote (US)", re: /\b(us only|usa only|united states only|us[-\s]based|u\.s\.[-\s]based)\b/i },
  { label: "Remote (US)", re: /\b(us|usa|united states)\b/i },
  { label: "Remote (EU)", re: /\b(eu only|europe only|eu[-\s]based|european union)\b/i },
  { label: "Remote (EU)", re: /\b(europe|eu timezone)\b/i },
  { label: "Remote (UK)", re: /\b(uk only|united kingdom|u\.k\.)\b/i },
  { label: "Remote (Canada)", re: /\bcanada\b/i },
  { label: "Remote (APAC)", re: /\b(apac|asia[-\s]pacific)\b/i },
  { label: "Remote (LATAM)", re: /\b(latam|latin america)\b/i },
];

// Best-effort only — freeform job text is inconsistent. Falls back to
// "Unspecified" rather than guessing wrong.
export function guessLocation(text: string): string {
  for (const { label, re } of PATTERNS) {
    if (re.test(text)) return label;
  }
  return "Unspecified";
}
