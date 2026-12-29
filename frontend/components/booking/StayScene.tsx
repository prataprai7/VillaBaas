import type { ReactNode } from "react";
import Photo from "@/components/site/Photo";

interface Props {
  photo: string;
  summary: ReactNode;
  children: ReactNode;
}

/** The villa's photo across the screen, with one card that says where the booking stands. */
export default function StayScene({ photo, summary, children }: Props) {
  return (
    <section className="vk-scene">
      <div className="vk-scene-photo">
        <Photo src={photo} alt="" sizes="100vw" priority />
      </div>
      <div className="vk-scene-inner">
        <div className="vk-scene-stay">{summary}</div>
        <div className="vk-scene-card">{children}</div>
      </div>
    </section>
  );
}
