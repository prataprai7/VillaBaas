"use client";

import { FormEvent, useState, useTransition } from "react";
import { LinkedHost, linkVillaHost, unlinkVillaHost, VillaHost as Host } from "@/lib/actions/admin/host-action";
import ConfirmButton from "./ConfirmButton";
import "./bookings.css";

interface Props {
  villaId: string;
  host: Host | null;
  problem?: string;
}

/** Who may answer this villa's requests and change its calendar and prices. */
export default function VillaHost({ villaId, host, problem }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [linked, setLinked] = useState<LinkedHost | null>(null);
  const [error, setError] = useState(problem ?? "");
  const [copied, setCopied] = useState(false);
  const [busy, startWork] = useTransition();

  const link = (details: { name: string; email: string; phone: string }) =>
    startWork(async () => {
      setError("");
      setCopied(false);
      const result = await linkVillaHost(villaId, details);
      if (!result.ok) return setError(result.message);
      setLinked(result.data);
      setIsEditing(false);
    });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    link({ name: String(form.get("name")), email: String(form.get("email")), phone: String(form.get("phone")) });
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setError("Select the link and copy it by hand.");
    }
  };

  const failure = error && <p className="ab-error" role="alert">{error}</p>;
  const showsForm = isEditing || !host;
  const inviteUrl = linked?.invitePath && typeof window !== "undefined" ? window.location.origin + linked.invitePath : null;

  return (
    <section className="ab ab-host" aria-labelledby="villa-host">
      <div className="ab-item">
        <div className="ab-head">
          <div>
            <h3 id="villa-host">Host</h3>
            <p>{host ? `${host.name}, ${host.phone}, ${host.email}` : "No host has an account for this villa. The team answers its requests."}</p>
          </div>
          {host && <span className={`ab-stage ${host.active ? "ab-booked" : "ab-requested"}`}>{host.active ? "Can log in" : "Invited"}</span>}
        </div>

        {linked && host && (
          <div className="ab-sent" role="status">
            <p>{linked.emailSent ? `We emailed ${linked.host.email}.` : `The email to ${linked.host.email} could not be sent.`}</p>
            {inviteUrl && (
              <>
                <p>You can also send this link yourself. It lets the host choose a password, works for 7 days, and older links stop working. Only send it to the host.</p>
                <div className="ab-link">
                  <input readOnly value={inviteUrl} aria-label="Link for the host" onFocus={(event) => event.target.select()} />
                  <button type="button" className="ab-button" onClick={() => copy(inviteUrl)}>{copied ? "Copied" : "Copy link"}</button>
                </div>
              </>
            )}
          </div>
        )}

        {showsForm ? (
          <form className="ab-form" onSubmit={submit}>
            <p>The host can then answer requests, block nights and change prices. We email them a link to choose a password.</p>
            <label>
              First and last name
              <input name="name" required maxLength={100} defaultValue={host?.name} />
            </label>
            <label>
              Email
              <input name="email" type="email" required defaultValue={host?.email} />
            </label>
            <label>
              Phone, shown to guests who paid
              <input name="phone" type="tel" required minLength={7} maxLength={20} defaultValue={host?.phone} />
            </label>
            {failure}
            <div className="ab-actions">
              <button type="submit" className="ab-button ab-dark" disabled={busy}>{busy ? "Saving…" : host ? "Save host" : "Invite the host"}</button>
              {host && <button type="button" className="ab-button" disabled={busy} onClick={() => setIsEditing(false)}>Go back</button>}
            </div>
          </form>
        ) : (
          <div className="ab-actions">
            {failure}
            {!host.active && (
              <button type="button" className="ab-button ab-dark" disabled={busy} onClick={() => link(host)}>
                {busy ? "Sending…" : "Send a new link"}
              </button>
            )}
            <button type="button" className="ab-button" disabled={busy} onClick={() => setIsEditing(true)}>Change</button>
            <ConfirmButton
              label="Remove host"
              question={`Remove ${host.name}? They can no longer see this villa’s bookings or change its calendar.`}
              yes="Yes, remove"
              onYes={() => unlinkVillaHost(villaId)}
            />
          </div>
        )}
      </div>
    </section>
  );
}
