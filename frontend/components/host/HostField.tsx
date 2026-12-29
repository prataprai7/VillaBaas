import type { InputHTMLAttributes } from "react";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  note?: string;
  problem?: string;
}

/** An amount or a number, with its label inside the box and what is wrong with it below. */
export default function HostField({ id, label, note, problem, ...input }: Props) {
  const below = problem ?? note;
  return (
    <div>
      <div className="vk-input">
        <label htmlFor={id}>{label}</label>
        <input id={id} inputMode="numeric" autoComplete="off" aria-invalid={Boolean(problem)} aria-describedby={below ? `${id}-note` : undefined} {...input} />
      </div>
      {below && <p id={`${id}-note`} className={problem ? "vk-input-problem" : "vk-input-note"} role={problem ? "alert" : undefined}>{below}</p>}
    </div>
  );
}
