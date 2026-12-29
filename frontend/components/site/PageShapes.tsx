import { CSSProperties } from "react";
import { isVillaPage } from "@/lib/page-motion";

/** A grey shape. Without a height it is as tall as its place. */
function Shape({ w, h, className = "" }: { w?: string; h?: number; className?: string }) {
  return <i className={`vk-shape ${className}`} style={{ width: w, height: h } as CSSProperties} />;
}

const cards = (count: number) =>
  Array.from({ length: count }, (_, i) => (
    <div key={i}>
      <Shape className="vk-shape-photo" />
      <Shape w="60%" h={24} />
      <Shape w="40%" h={16} />
    </div>
  ));

/** The title and cards of trips, bookings and host pages. */
export function PanelShapes() {
  return (
    <div className="vk-shapes-panels">
      <Shape w="min(420px, 80%)" h={62} />
      <Shape w="min(300px, 60%)" h={20} />
      <div>
        <Shape className="vk-shape-panel" />
        <Shape className="vk-shape-panel" />
      </div>
    </div>
  );
}

/** Grey shapes where the parts of a page will be, while it loads. */
export default function PageShapes({ path, photo }: { path: string; photo?: string }) {
  if (path === "/") {
    return (
      <div className="vk-shapes-home">
        <Shape w="min(520px, 80%)" h={84} />
        <Shape w="min(420px, 66%)" h={84} />
        <Shape w="min(600px, 90%)" h={84} />
      </div>
    );
  }
  if (path === "/villas") {
    return (
      <div className="vk-shapes-list">
        <Shape w="min(560px, 90%)" h={84} />
        <Shape className="vk-shape-search" />
        <div className="vk-shapes-cards">{cards(5)}</div>
      </div>
    );
  }
  if (isVillaPage(path)) {
    return (
      <div className="vk-shapes-villa">
        <Shape w="180px" h={18} />
        <Shape w="min(620px, 90%)" h={70} />
        <Shape w="240px" h={20} />
        <div>
          <div>
            {/* The same file as on the card, so it is there at once. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="vk-shape vk-shape-gallery">{photo && <img src={photo} alt="" />}</div>
            <div className="vk-shapes-thumbs">{Array.from({ length: 6 }, (_, i) => <Shape key={i} />)}</div>
          </div>
          <Shape className="vk-shape-book" />
        </div>
      </div>
    );
  }
  if (/^\/(login|signup|forgot-password)/.test(path)) {
    return (
      <div className="vk-shapes-form">
        <Shape w="80%" h={56} />
        <Shape h={68} />
        <Shape h={68} />
        <Shape h={60} />
      </div>
    );
  }
  return <PanelShapes />;
}
