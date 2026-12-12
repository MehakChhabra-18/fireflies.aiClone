import { Fragment } from "react";

export interface HighlightedTextProps {
  text: string;
  /** Case-insensitive search term; empty means no highlighting. */
  query: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Wraps every case-insensitive occurrence of `query` in a <mark>. */
export function HighlightedText({ text, query }: HighlightedTextProps) {
  const needle = query.trim();
  if (!needle) return <>{text}</>;

  // A capturing split puts the matches at odd indices.
  const parts = text.split(new RegExp(`(${escapeRegExp(needle)})`, "gi"));

  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className="rounded-sm bg-warning/35 px-0.5 text-ink">
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

export default HighlightedText;
