import { Resend } from "resend";
import { Arrival, DeclineReason, IBooking, VillaHost } from "../models/booking.model";
import { amountPaid } from "../utils/booking-view.util";
import { hostShare } from "../utils/fee.util";

const resend = new Resend(process.env.RESEND_API_KEY);

// Resend's test sender only delivers to the owner of the Resend account. Guests
// get no email until EMAIL_FROM names an address on a domain verified there.
const FROM_ADDRESS = process.env.EMAIL_FROM || "VillaKhoj <onboarding@resend.dev>";
const SITE = process.env.FRONTEND_URL || "http://localhost:3000";

const npr = (amount: number) => `NPR ${amount.toLocaleString("en-US")}`;

// Stays are stored as midnight UTC of a day in Nepal.
const day = (date: Date) =>
    date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const moment = (date: Date) => {
    const inNepal = { timeZone: "Asia/Kathmandu" } as const;
    const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", ...inNepal });
    return `${date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", ...inNepal })}, ${time} Nepal time`;
};

const many = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Names, messages and villa details are typed by people, so they can't be trusted as HTML.
const escape = (text: string) =>
    text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

interface Letter {
    title: string;
    text: string;
    rows: [label: string, value: string][];
    button?: { label: string; path: string };
    note?: string;
}

/** All emails share one look. Plain values go in; escaping happens here. Tables, because mail apps need them. */
function draw({ title, text, rows, button, note }: Letter): string {
    const row = ([label, value]: [string, string]) => `
      <tr>
        <td style="padding:10px 0;border-top:1px solid #e6e6e2;color:#4f5a53;vertical-align:top">${escape(label)}</td>
        <td style="padding:10px 0;border-top:1px solid #e6e6e2;text-align:right;font-weight:500">${escape(value)}</td>
      </tr>`;
    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title></head>
<body style="margin:0;padding:24px 12px;background:#dfe6cd;color:#14211a;font-family:Inter,'Helvetica Neue',Arial,sans-serif;font-size:16px;line-height:1.5">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px">
      <tr><td style="padding:32px">
        <p style="margin:0 0 24px;font-weight:600">VillaKhoj</p>
        <h1 style="margin:0 0 12px;font-size:30px;line-height:1.15;font-weight:500;letter-spacing:-0.03em">${escape(title)}</h1>
        <p style="margin:0 0 24px;color:#3e4a42">${escape(text)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px">${rows.map(row).join("")}</table>
        ${button ? `<p style="margin:28px 0 0"><a href="${escape(SITE + button.path)}" style="display:inline-block;padding:15px 28px;border-radius:28px;background:#b5122e;color:#ffffff;text-decoration:none;font-weight:500">${escape(button.label)}</a></p>` : ""}
        ${note ? `<p style="margin:24px 0 0;font-size:14px;color:#4f5a53">${escape(note)}</p>` : ""}
      </td></tr>
    </table>
  </td></tr></table>
</body>
</html>`;
}

async function send(to: string, subject: string, letter: Letter): Promise<void> {
    // Resend reports most problems in its answer instead of throwing.
    const { error } = (await resend.emails.send({ from: FROM_ADDRESS, to, subject, html: draw(letter) })) ?? {};
    if (error) throw new Error(error.message);
}

const codeOf = (booking: IBooking) => booking.code ?? `#${booking._id.toString().slice(-8).toUpperCase()}`;
const tripPath = (booking: IBooking) => `/trips/${booking._id}`;

const stayRows = (booking: IBooking): Letter["rows"] => [
    ["Villa", `${booking.villaName}, ${booking.location}`],
    ["Check in", day(booking.checkIn)],
    ["Check out", day(booking.checkOut)],
    ["Your stay", `${many(booking.nights, "night")}, ${many(booking.guests, "guest")}`],
];

const moneyRows = (booking: IBooking): Letter["rows"] => {
    const paid = amountPaid(booking);
    const rest = booking.totalPrice - paid;
    const due = booking.terms?.refundUntil;
    return [
        ["Total", npr(booking.totalPrice)],
        ["Paid with Khalti", npr(paid)],
        ...(rest > 0 ? [[due ? `To pay by ${day(due)}` : "Left to pay", npr(rest)] as [string, string]] : []),
    ];
};

export async function sendRequestAcceptedEmail(to: string, name: string, booking: IBooking): Promise<void> {
    const { advance = booking.totalPrice, refundUntil } = booking.terms ?? {};
    await send(to, `The host said yes: ${booking.villaName}`, {
        title: "The host confirmed your dates",
        text: `Good news, ${name}. Pay by ${moment(booking.request!.payBy!)} to book the villa. After that the host stops holding your dates.`,
        rows: [
            ...stayRows(booking),
            ["Total", npr(booking.totalPrice)],
            ["Books the villa", npr(advance)],
            ...(refundUntil ? [["Full refund if you cancel by", day(refundUntil)] as [string, string]] : []),
        ],
        button: { label: "Pay with Khalti", path: `${tripPath(booking)}/pay` },
    });
}

const DECLINED: Record<DeclineReason, [title: string, why: string]> = {
    dates:   ["Not free on those dates", "The host can't take your dates"],
    guests:  ["Your group is too big for this villa", "The host can't take a group of your size"],
    repairs: ["The villa is being repaired", "The villa is being repaired on your dates"],
    other:   ["The host can't take your request", "The host can't take this stay"],
};

/** The host said no, or didn't answer in time. */
export async function sendRequestClosedEmail(to: string, name: string, booking: IBooking): Promise<void> {
    const declined = booking.request?.answer === "declined";
    const [saidNo, why] = DECLINED[booking.request?.declineReason ?? "dates"];
    await send(to, `Your request for ${booking.villaName} is closed`, {
        title: declined ? saidNo : "The host didn't answer in time",
        text: `Sorry, ${name}. ${declined ? why : "We haven't heard from the host"}, so your request is closed. You haven't been charged.`,
        rows: stayRows(booking),
        button: { label: "See other villas", path: "/villas" },
    });
}

export async function sendBookingConfirmationEmail(to: string, name: string, booking: IBooking): Promise<void> {
    await send(to, `Booking confirmed: ${booking.villaName}`, {
        title: "The villa is yours",
        text: `Thank you, ${name}. We received your payment and your booking is confirmed.`,
        rows: [
            ["Booking code", codeOf(booking)],
            ...stayRows(booking),
            ...moneyRows(booking),
            ...(booking.host ? [["Your host", `${booking.host.name}, ${booking.host.phone}`] as [string, string]] : []),
            ...(booking.host?.address ? [["Address", booking.host.address] as [string, string]] : []),
        ],
        button: { label: "See your trip", path: tripPath(booking) },
    });
}

export async function sendPaidInFullEmail(to: string, name: string, booking: IBooking): Promise<void> {
    const full = amountPaid(booking) >= booking.totalPrice;
    await send(to, `Payment received: ${booking.villaName}`, {
        title: full ? "Your stay is paid in full" : "We received your payment",
        text: `Thank you, ${name}. ${full ? "There is nothing more to pay." : "See below what is left."}`,
        rows: [["Booking code", codeOf(booking)], ...stayRows(booking), ...moneyRows(booking)],
        button: { label: "See your trip", path: tripPath(booking) },
    });
}

export async function sendRestReminderEmail(to: string, name: string, booking: IBooking): Promise<void> {
    await send(to, `The rest is due soon: ${booking.villaName}`, {
        title: "Time to pay the rest",
        text: `Hello ${name}. The rest of your stay is due by ${day(booking.terms!.refundUntil!)}. That is also the last day to cancel for a full refund.`,
        rows: [["Booking code", codeOf(booking)], ...stayRows(booking), ...moneyRows(booking)],
        button: { label: "Pay the rest", path: `${tripPath(booking)}/pay` },
    });
}

export async function sendBookingCancellationEmail(to: string, name: string, booking: IBooking): Promise<void> {
    const paid = amountPaid(booking);
    const refund = booking.refund?.amount ?? 0;
    await send(to, `Cancelled: ${booking.villaName}`, {
        title: "Your booking is cancelled",
        text: refund
            ? `Hello ${name}. We'll send ${npr(refund)} back to the Khalti account you paid from.`
            : `Hello ${name}. ${paid ? "This stay could no longer be refunded." : "You haven't been charged."}`,
        rows: [...stayRows(booking), ...(paid ? [["Paid", npr(paid)], ["You get back", npr(refund)]] as Letter["rows"] : [])],
        note: "Didn't you cancel this booking? Please contact us right away.",
    });
}

/** `path` holds the secret of the link, so it must never be logged. */
export async function sendPasswordResetEmail(to: string, name: string, path: string): Promise<void> {
    await send(to, "Choose a new VillaKhoj password", {
        title: "Choose a new password",
        text: `Hello ${name}. Use this button within 15 minutes. After that the link stops working and you can ask for a new one.`,
        rows: [],
        button: { label: "Choose a new password", path },
        note: "Didn't ask for this? Then you can ignore this email. Your password stays the same.",
    });
}

const ARRIVAL_TEXT: Record<Arrival, string> = {
    afternoon: "In the afternoon, before 5 PM",
    evening: "5 to 8 PM",
    late: "After 8 PM",
    unknown: "Not known yet",
};

/** Tells the team to ask the host, unless the host was told too. Only sent when BOOKINGS_EMAIL says where to. */
export async function sendTeamRequestEmail(booking: IBooking, hostTold = false): Promise<void> {
    const to = process.env.BOOKINGS_EMAIL;
    if (!to || !booking.request) return;
    const { guestName, phone, arrival, message, answerBy } = booking.request;
    await send(to, `New request: ${booking.villaName}, ${day(booking.checkIn)}`, {
        title: "A guest is waiting for an answer",
        text: `${hostTold ? "The host was told too and can answer it themselves" : "Ask the host, then answer"} by ${moment(answerBy)}. After that the request closes by itself.`,
        rows: [
            ...stayRows(booking),
            ["Total", npr(booking.totalPrice)],
            ["Guest", `${guestName}, ${phone}`],
            ["Arrives", ARRIVAL_TEXT[arrival]],
            ...(message ? [["Message", message] as [string, string]] : []),
        ],
        button: { label: "Answer the request", path: "/admin/bookings" },
    });
}

// To hosts

const hostMoneyRows = (booking: IBooking): Letter["rows"] => {
    const { fee, net } = hostShare(booking.totalPrice);
    return [["The guest pays", npr(booking.totalPrice)], ["Our fee", npr(fee)], ["You get", npr(net)]];
};

const guestOf = (booking: IBooking) => booking.request?.guestName ?? "A guest";

/** `path` holds the secret of the link, so it must never be logged. */
export async function sendHostInviteEmail(to: string, name: string, villa: string, path: string): Promise<void> {
    await send(to, `Your host page for ${villa}`, {
        title: "Answer your guests yourself",
        text: `Hello ${name}. Your page for ${villa} on VillaKhoj is ready. Choose a password to see requests, answer guests and set your nights and prices. The button works for 7 days.`,
        rows: [],
        button: { label: "Choose a password", path },
        note: "Don't you own this villa? Then you can ignore this email.",
    });
}

export async function sendHostVillaAddedEmail(to: string, name: string, villa: string): Promise<void> {
    await send(to, `${villa} is on your host page`, {
        title: "Your villa is ready",
        text: `Hello ${name}. You can now answer guests and set nights and prices for ${villa}.`,
        rows: [],
        button: { label: "Open your host page", path: "/host" },
    });
}

/** The phone number stays out, because the host only gets it by saying yes. */
export async function sendHostRequestEmail(to: string, booking: IBooking): Promise<void> {
    const { arrival, message, answerBy } = booking.request!;
    await send(to, `New request: ${booking.villaName}, ${day(booking.checkIn)}`, {
        title: `${guestOf(booking)} asks for your villa`,
        text: `Answer by ${moment(answerBy)}. After that the request closes by itself.`,
        rows: [
            ...stayRows(booking),
            ...hostMoneyRows(booking),
            ["Arrives", ARRIVAL_TEXT[arrival]],
            ...(message ? [["Message", message] as [string, string]] : []),
        ],
        button: { label: "Answer the request", path: `/host/requests/${booking._id}` },
    });
}

export async function sendHostBookedEmail(to: string, booking: IBooking): Promise<void> {
    const paid = amountPaid(booking);
    await send(to, `Booked: ${booking.villaName}, ${day(booking.checkIn)}`, {
        title: "Your villa is booked",
        text: paid
            ? `${guestOf(booking)} paid ${paid >= booking.totalPrice ? "in full" : "the advance"}. The nights are theirs.`
            : `${guestOf(booking)} booked and pays at the villa.`,
        rows: [
            ...stayRows(booking),
            ...hostMoneyRows(booking),
            ...(booking.request ? [["Guest's phone", booking.request.phone] as [string, string]] : []),
        ],
        button: { label: "See the booking", path: `/host/requests/${booking._id}` },
    });
}

export async function sendHostCancelledEmail(to: string, booking: IBooking): Promise<void> {
    await send(to, `Cancelled: ${booking.villaName}, ${day(booking.checkIn)}`, {
        title: "The guest cancelled",
        text: `${guestOf(booking)} isn't coming. Other guests can ask for these nights again.`,
        rows: stayRows(booking),
        button: { label: "Open your calendar", path: `/host/calendar?villa=${booking.villaId}` },
    });
}

/** Tells the team that a villa waits to be checked. Only sent when BOOKINGS_EMAIL says where to. */
export async function sendTeamListingEmail(villa: string, place: string, host: VillaHost): Promise<void> {
    const to = process.env.BOOKINGS_EMAIL;
    if (!to) return;
    await send(to, `New villa to check: ${villa}`, {
        title: "A new villa is waiting for you",
        text: "Check the photos, the address and that it is theirs to rent out. Guests can't see it until you approve it.",
        rows: [["Villa", `${villa}, ${place}`], ["Host", `${host.name}, ${host.phone}`]],
        button: { label: "Check the villa", path: "/admin/listings" },
    });
}

export async function sendListingApprovedEmail(to: string, name: string, villa: string): Promise<void> {
    await send(to, `${villa} is on VillaKhoj`, {
        title: "Your villa is on the site",
        text: `Good news, ${name}. We checked ${villa}, and guests can ask for dates now. We email you about each request, and you have 24 hours to answer.`,
        rows: [],
        button: { label: "Open your host page", path: "/host" },
        note: "Is it booked somewhere else too? Block those nights in your calendar first.",
    });
}

export async function sendListingChangesEmail(to: string, name: string, villa: string, note: string, id: string): Promise<void> {
    await send(to, `One more thing about ${villa}`, {
        title: "Please change something first",
        text: `Hello ${name}. We looked at ${villa}. Change what is below, then send it again.`,
        rows: [["From our team", note]],
        button: { label: "Open your villa", path: `/host/listing?id=${id}` },
    });
}
