import Icon from "@/components/site/Icon";

export interface Moment {
  state: "done" | "now" | "later";
  title: string;
  text?: string;
}

/** What has happened and what comes next. */
export default function Timeline({ moments }: { moments: Moment[] }) {
  return (
    <ol className="vk-timeline">
      {moments.map(({ state, title, text }) => (
        <li key={title} className={`vk-timeline-${state}`} aria-current={state === "now" ? "step" : undefined}>
          <i>
            {state === "done" && <Icon name="tick" size={16} strokeWidth={2} />}
            {state === "now" && <Icon name="clock" size={16} strokeWidth={1.8} />}
          </i>
          <div>
            <b>{title}</b>
            {text && <span>{text}</span>}
          </div>
        </li>
      ))}
    </ol>
  );
}
