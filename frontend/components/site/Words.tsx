import { CSSProperties } from "react";

export const nth = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * Large words that rise into place one after another. Whole words or lines
 * only, because Nepali letters join and can't be moved one by one.
 */
export default function Words({ parts, lines }: { parts: string[]; lines?: boolean }) {
  return (
    <span className={`vk-words${lines ? " vk-words-lines" : ""}`}>
      {parts.map((part, i) => (
        <span key={i} style={nth(i)}><span>{part}</span>{i < parts.length - 1 && " "}</span>
      ))}
    </span>
  );
}
