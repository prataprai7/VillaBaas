import type { InputHTMLAttributes, ReactNode } from "react";

interface BoxProps {
  id: string;
  label: string;
  note?: string;
  problem?: string;
}

/** For the input in a FieldBox with the same props. */
export const describedBy = ({ id, note, problem }: BoxProps) => ({
  id,
  "aria-invalid": Boolean(problem),
  "aria-describedby": problem || note ? `${id}-note` : undefined,
});

/** An input with its label inside the box, and what is wrong with it below. */
export function FieldBox({ id, label, note, problem, children }: BoxProps & { children: ReactNode }) {
  const below = problem ?? note;
  return (
    <div>
      <div className="vk-input">
        <label htmlFor={id}>{label}</label>
        {children}
      </div>
      {below && <p id={`${id}-note`} className={problem ? "vk-input-problem" : "vk-input-note"} role={problem ? "alert" : undefined}>{below}</p>}
    </div>
  );
}

/** One line of text. An amount or a number, unless `inputMode` says otherwise. */
export default function HostField({ id, label, note, problem, ...input }: BoxProps & InputHTMLAttributes<HTMLInputElement>) {
  const box = { id, label, note, problem };
  return (
    <FieldBox {...box}>
      <input inputMode="numeric" autoComplete="off" {...describedBy(box)} {...input} />
    </FieldBox>
  );
}
