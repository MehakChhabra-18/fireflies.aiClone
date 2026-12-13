/** Notebook text/HTML helpers. */

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function htmlToText(html: string | null | undefined): string {
  if (!html) return "";
  if (typeof window !== "undefined" && typeof DOMParser !== "undefined") {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return (parsed.body.textContent ?? "").replace(/\s+/g, " ").trim();
  }
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&amp;|&lt;|&gt;|&quot;|&#39;/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/\s+/g, " ")
    .trim();
}

export function notePreview(html: string, maxLength = 190): string {
  const text = htmlToText(html);
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}

export function summaryToNoteHtml(summary: {
  content: string;
  keyPoints?: string | null;
  decisions: string | null;
  nextSteps: string | null;
}): string {
  const bullets = (text: string | null) =>
    (text ?? "")
      .split("\n")
      .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
      .filter(Boolean)
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join("");

  const decisions = bullets(summary.decisions);
  const nextSteps = bullets(summary.nextSteps);
  const keyPoints = bullets(summary.keyPoints ?? null);
  return [
    "<h2>AI summary</h2>",
    `<p>${escapeHtml(summary.content)}</p>`,
    keyPoints ? `<h3>Key points</h3><ul>${keyPoints}</ul>` : "",
    decisions ? `<h3>Key decisions</h3><ul>${decisions}</ul>` : "",
    nextSteps ? `<h3>Next steps</h3><ul>${nextSteps}</ul>` : "",
  ]
    .filter(Boolean)
    .join("");
}
