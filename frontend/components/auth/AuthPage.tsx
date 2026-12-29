import type { ReactNode } from "react";
import Photo from "@/components/site/Photo";
import Words from "@/components/site/Words";
import { fetchVillaOf } from "@/lib/api/villas-server";
import { getI18n } from "@/lib/i18n/server";
import { describePrice, summarize } from "@/lib/villas";
import "./auth.css";

/** The villas on the photos: what the card on the photo says comes from the villa itself. */
const PHOTOS = {
  pipal: { src: "/landing/hero.jpg", slug: "pipal-tree-mountain-villa" },
  pahad: { src: "/landing/pahad-farmhouse.jpg", slug: "pahad-farmhouse" },
} as const;

interface Props {
  photo: keyof typeof PHOTOS;
  title: string;
  /** Why the visitor is here, such as the villa they want to book. */
  reason?: string | null;
  lead?: ReactNode;
  children: ReactNode;
}

/** A form on the left and a villa photo behind it. */
export default async function AuthPage({ photo, title, reason, lead, children }: Props) {
  const i18n = await getI18n();
  const { src, slug } = PHOTOS[photo];
  const found = await fetchVillaOf(slug);
  const villa = found && summarize(found);
  const price = villa && describePrice(villa, i18n);

  return (
    <section className={`vk-auth vk-auth-${photo}`}>
      <div className="vk-auth-photo">
        <Photo src={src} alt="" sizes="100vw" priority quality={82} />
      </div>
      <div className="vk-auth-inner">
        <div className="vk-auth-form">
          <h1><Words parts={[title]} /></h1>
          {reason && <p className="vk-auth-reason">{reason}</p>}
          {lead && <p className="vk-auth-lead">{lead}</p>}
          {children}
        </div>
        {villa && price && (
          <p className="vk-auth-villa">
            <b>{i18n.villa(villa.name)}</b>
            <span>
              {i18n.t("home.heroCard", { place: i18n.place(villa.area), price: price.amount, per: price.perNight })}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
