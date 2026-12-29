import Link from "next/link";
import BookingHead from "@/components/booking/BookingHead";
import { getI18n } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/messages";
import "@/components/booking/booking.css";
import "./legal.css";

interface Props {
  title: MessageKey;
  lead: MessageKey;
  parts: { title: MessageKey; text: MessageKey }[];
  other: { href: string; label: MessageKey };
}

export default async function LegalPage({ title, lead, parts, other }: Props) {
  const { t } = await getI18n();
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <>
      <BookingHead title={t(title)} lead={t(lead)} />
      <div className="vk-legal">
        {parts.map((part) => (
          <section key={part.title}>
            <h2>{t(part.title)}</h2>
            <p>{t(part.text)}</p>
          </section>
        ))}
        <div className="vk-legal-end">
          {contact && <p>{t("legal.questions")} <a className="vk-legal-mail" href={`mailto:${contact}`}>{contact}</a></p>}
          <p>{t("legal.draft")}</p>
          <Link className="vk-pill vk-pill-line" href={other.href}>{t(other.label)}</Link>
        </div>
      </div>
    </>
  );
}
