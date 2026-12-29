import type { ReactNode } from "react";
import type { VillaDraft } from "@/lib/listing";

export type Change = (part: Partial<VillaDraft> | ((now: VillaDraft) => Partial<VillaDraft>)) => void;

/** What every part of the form gets. */
export interface SectionProps {
  draft: VillaDraft;
  change: Change;
  /** In the visitor's language. */
  problems: Partial<Record<keyof VillaDraft | "counts", string>>;
  /** False for a villa that is on the site already. */
  isNew: boolean;
}

interface Props {
  name: string;
  title: string;
  text?: string;
  /** About the whole part. Single fields show their own. */
  problem?: string;
  children: ReactNode;
}

export default function FormSection({ name, title, text, problem, children }: Props) {
  return (
    <section id={`form-${name}`} className="vk-bk-card vk-form-part" tabIndex={-1} aria-labelledby={`form-${name}-title`}>
      <h2 id={`form-${name}-title`}>{title}</h2>
      {text && <p className="vk-bk-text">{text}</p>}
      {children}
      {problem && <p className="vk-input-problem" role="alert">{problem}</p>}
    </section>
  );
}
