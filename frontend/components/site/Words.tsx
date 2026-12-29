import { CSSProperties } from "react";

export const nth = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * Large words that rise into place one after another. Whole words or lines
 * only, because Nepali letters join and can't be moved one by one.
 * With `underline`, a line draws itself under the last one.
 */
export default function Words({ parts, lines, underline }: { parts: string[]; lines?: boolean; underline?: boolean }) {
  return (
    <span className={`vk-words${lines ? " vk-words-lines" : ""}`}>
      {parts.map((part, i) => (
        <span key={i} style={nth(i)}>
          <span>
            {part}
            {underline && i === parts.length - 1 && (
              <svg className="vk-underline" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true">
                <path pathLength="1" d="M3 10C52 4 118 2.5 176 4.5S268 8 297 5" />
              </svg>
            )}
          </span>
          {i < parts.length - 1 && " "}
        </span>
      ))}
    </span>
  );
}
