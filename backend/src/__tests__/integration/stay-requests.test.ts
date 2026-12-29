import request from "supertest";
import app from "../../app";
import { BookedNightModel } from "../../models/booked-night.model";
import { BookingModel } from "../../models/booking.model";
import { UserModel } from "../../models/user.model";
import { BOOKING_API, KHALTI_API, createVilla, daysFromNow, postBooking, registerAndLogin } from "../helpers";

jest.mock("../../services/khalti.service", () => ({
  initiateKhaltiPayment: jest.fn(),
  lookupKhaltiPayment: jest.fn(),
}));

jest.mock("../../services/email.service", () => ({
  sendBookingConfirmationEmail: jest.fn(),
  sendBookingCancellationEmail: jest.fn(),
  sendPaidInFullEmail: jest.fn(),
  sendRequestAcceptedEmail: jest.fn(),
  sendRequestClosedEmail: jest.fn(),
  sendRestReminderEmail: jest.fn(),
  sendTeamRequestEmail: jest.fn().mockResolvedValue(undefined),
}));

import * as mail from "../../services/email.service";
import { initiateKhaltiPayment, lookupKhaltiPayment } from "../../services/khalti.service";
import { checkOpenPayments, remindAboutRest, tellAboutUnanswered } from "../../services/regular-checks.service";

const ADMIN_API = "/api/v1/admin/bookings";
const HOUR = 60 * 60 * 1000;
const HOST = { hostName: "Example Host", hostPhone: "+977 9800000000" };
const mockInitiate = initiateKhaltiPayment as jest.Mock;
const mockLookup = lookupKhaltiPayment as jest.Mock;

let guest: string;
let admin: string;

// Two nights at 5,000 with half first and a full refund until 14 days before.
const half = (overrides = {}) => createVilla({ terms: { advancePercent: 50, refundDays: 14 }, ...overrides });

beforeEach(async () => {
  jest.clearAllMocks();
  mockInitiate.mockReset();
  mockLookup.mockReset();
  guest = await registerAndLogin("guest@example.com");
  admin = await registerAndLogin("admin@example.com");
  await UserModel.updateOne({ email: "admin@example.com" }, { role: "admin" });
});

const as = (token: string) => ({ Authorization: `Bearer ${token}` });

const ask = (villaId: unknown, overrides = {}, token = guest) =>
  request(app).post(`${BOOKING_API}/requests`).set(as(token)).send({
    villaId,
    checkIn: daysFromNow(40),
    checkOut: daysFromNow(42),
    guests: 2,
    guestName: "Test Guest",
    phone: "+977 9811111111",
    arrival: "afternoon",
    ...overrides,
  });

const answer = (id: string, what: "accept" | "decline", body: object = HOST) =>
  request(app).patch(`${ADMIN_API}/${id}/${what}`).set(as(admin)).send(body);

const see = async (id: string, token = guest) => (await request(app).get(`${BOOKING_API}/${id}`).set(as(token))).body.data;

const startPaying = (id: string, pidx: string) => {
  mockInitiate.mockResolvedValueOnce({ pidx, payment_url: `https://khalti.test/${pidx}`, expires_at: "", expires_in: 3600 });
  return request(app).post(`${KHALTI_API}/initiate`).set(as(guest)).send({ bookingId: id });
};

const khaltiSays = (status: string, amountNPR = 0) =>
  mockLookup.mockResolvedValue({ pidx: "", total_amount: amountNPR * 100, status, transaction_id: "", fee: 0, refunded: false });

const comeBack = (id: string, pidx: string) =>
  request(app).get(`${KHALTI_API}/verify`).query({ pidx, bookingId: id }).set(as(guest));

async function pay(id: string, pidx: string, amount: number) {
  await startPaying(id, pidx);
  khaltiSays("Completed", amount);
  return comeBack(id, pidx);
}

async function accepted(villaId: unknown, overrides = {}) {
  const id = (await ask(villaId, overrides)).body.data._id as string;
  expect((await answer(id, "accept")).status).toBe(200);
  return id;
}

describe("Asking a host", () => {
  it("saves the request without holding the dates or taking money", async () => {
    const villa = await half();
    const res = await ask(villa._id);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ stage: "requested", status: "unpaid", totalPrice: 10000, amountDue: 0 });
    expect(res.body.data.terms.advance).toBe(5000);
    expect(res.body.data.terms.refundUntil.slice(0, 10)).toBe(daysFromNow(26));
    expect(res.body.data.code).toMatch(/^VK-[2-9A-Z]{6}$/);
    expect(await BookedNightModel.countDocuments()).toBe(0);
    expect((await startPaying(res.body.data._id, "early")).status).toBe(400);
    expect(mockInitiate).not.toHaveBeenCalled();
  });

  it("asks for a name and a phone number", async () => {
    const villa = await half();
    expect((await ask(villa._id, { phone: "abc" })).status).toBe(400);
    expect((await ask(villa._id, { guestName: " " })).status).toBe(400);
  });

  it("refuses taken dates and the same request twice", async () => {
    const villa = await half();
    expect((await ask(villa._id)).status).toBe(201);
    expect((await ask(villa._id)).status).toBe(409);

    const other = await registerAndLogin("other@example.com");
    await postBooking(other, { villaId: villa._id, checkIn: daysFromNow(60), checkOut: daysFromNow(62), guests: 2 });
    expect((await ask(villa._id, { checkIn: daysFromNow(61), checkOut: daysFromNow(63) })).status).toBe(409);
  });

  it("closes a request nobody answered, and tells the guest once", async () => {
    const id = (await ask((await half())._id)).body.data._id;
    await BookingModel.updateOne({ _id: id }, { "request.answerBy": new Date(Date.now() - 1000) });

    expect(await see(id)).toMatchObject({ stage: "expired", status: "cancelled" });
    expect((await answer(id, "accept")).status).toBe(400);
    await tellAboutUnanswered();
    await tellAboutUnanswered();
    expect(mail.sendRequestClosedEmail).toHaveBeenCalledTimes(1);
  });
});

describe("The host's answer", () => {
  it("is for the team only", async () => {
    const id = (await ask((await half())._id)).body.data._id;
    expect((await request(app).get(ADMIN_API).set(as(guest))).status).toBe(403);
    expect((await request(app).patch(`${ADMIN_API}/${id}/accept`).set(as(guest)).send(HOST)).status).toBe(403);
    expect((await request(app).get(ADMIN_API).set(as(admin))).body.data).toHaveLength(1);
  });

  it("holds the dates after a yes, and keeps the host's number back until the guest pays", async () => {
    const villa = await half();
    const id = await accepted(villa._id);

    const booking = await see(id);
    expect(booking).toMatchObject({ stage: "confirmed", amountDue: 5000 });
    expect(booking.host).toBeUndefined();
    expect(await BookedNightModel.countDocuments({ bookingId: id })).toBe(2);
    expect(mail.sendRequestAcceptedEmail).toHaveBeenCalledTimes(1);

    const publicVilla = await request(app).get(`/api/v1/villas/${villa._id}`);
    expect(JSON.stringify(publicVilla.body)).not.toContain(HOST.hostPhone);
  });

  it("closes the request after a no", async () => {
    const id = (await ask((await half())._id)).body.data._id;
    expect((await answer(id, "decline")).body.data.stage).toBe("declined");
    expect((await answer(id, "accept")).status).toBe(400);
  });

  it("can't give the same dates to two guests", async () => {
    const villa = await half();
    const other = await registerAndLogin("other@example.com");
    const first = (await ask(villa._id)).body.data._id;
    const second = (await ask(villa._id, {}, other)).body.data._id;
    expect((await answer(first, "accept")).status).toBe(200);
    expect((await answer(second, "accept")).status).toBe(409);
    expect((await see(second, other)).stage).toBe("requested");
  });

  it("needs the advance and the refund rule when the villa doesn't have them", async () => {
    const id = (await ask((await createVilla())._id)).body.data._id;
    expect((await answer(id, "accept")).status).toBe(400);
    expect((await answer(id, "accept", { ...HOST, advance: 3000 })).status).toBe(400);
    expect((await answer(id, "accept", { ...HOST, advance: 99999, refundDays: 7 })).status).toBe(400);
    const res = await answer(id, "accept", { ...HOST, advance: 3000, refundDays: 7 });
    expect(res.body.data.amountDue).toBe(3000);
  });
});

describe("Paying", () => {
  it("books with the advance and then takes the rest", async () => {
    const id = await accepted((await half())._id);

    expect((await pay(id, "first", 5000)).body.data).toMatchObject({
      stage: "booked", amountPaid: 5000, amountDue: 5000, host: { name: "Example Host" },
    });
    expect(mockInitiate).toHaveBeenLastCalledWith(expect.objectContaining({ amountNPR: 5000 }));
    expect(await BookedNightModel.countDocuments({ bookingId: id, expiresAt: null })).toBe(2);

    expect((await pay(id, "second", 5000)).body.data).toMatchObject({ amountPaid: 10000, amountDue: 0 });
    expect(mail.sendBookingConfirmationEmail).toHaveBeenCalledTimes(1);
    expect(mail.sendPaidInFullEmail).toHaveBeenCalledTimes(1);
    expect((await startPaying(id, "third")).status).toBe(400);
  });

  it("counts a payment once, even when it is checked twice at the same moment", async () => {
    const id = await accepted((await half())._id);
    await startPaying(id, "first");
    khaltiSays("Completed", 5000);
    const answers = await Promise.all([comeBack(id, "first"), comeBack(id, "first"), comeBack(id, "first")]);
    expect(answers.map((res) => res.status)).toEqual([200, 200, 200]);
    expect((await see(id)).amountPaid).toBe(5000);
    expect((await BookingModel.findById(id))!.khaltiRefundsDue).toHaveLength(0);
  });

  it("refuses an amount Khalti didn't fully receive", async () => {
    const id = await accepted((await half())._id);
    expect((await pay(id, "short", 4000)).status).toBe(400);
    expect((await see(id)).stage).toBe("confirmed");
  });

  it("asks for the full price when it is too late for a refund", async () => {
    const id = await accepted((await half())._id, { checkIn: daysFromNow(10), checkOut: daysFromNow(12) });
    expect((await see(id)).amountDue).toBe(10000);
  });

  it("stops when the day to pay is over", async () => {
    const id = await accepted((await half())._id);
    const past = new Date(Date.now() - 1000);
    await BookingModel.updateOne({ _id: id }, { "request.payBy": past, holdUntil: past });
    expect((await see(id)).stage).toBe("expired");
    expect((await startPaying(id, "late")).status).toBe(400);
  });

  it("keeps the dates while Khalti checks, and doesn't start a second payment", async () => {
    const id = await accepted((await half())._id);
    await startPaying(id, "slow");
    khaltiSays("Pending");
    expect((await comeBack(id, "slow")).body.data).toEqual({ status: "Pending" });
    expect((await BookingModel.findById(id))!.holdUntil!.getTime()).toBeGreaterThan(Date.now() + 23 * HOUR);
    expect((await startPaying(id, "again")).status).toBe(409);

    khaltiSays("Completed", 5000);
    expect((await startPaying(id, "again")).status).toBe(409);
    expect((await see(id)).stage).toBe("booked");
  });

  it("lets the guest try again after leaving Khalti", async () => {
    const id = await accepted((await half())._id);
    await startPaying(id, "left");
    khaltiSays("User canceled");
    expect((await comeBack(id, "left")).body.data.status).toBe("User canceled");
    expect((await startPaying(id, "again")).status).toBe(200);
  });

  it("finds the payment of a guest who never came back", async () => {
    const id = await accepted((await half())._id);
    await startPaying(id, "gone");
    khaltiSays("Completed", 5000);
    await checkOpenPayments(new Date(Date.now() + 5 * 60 * 1000));
    expect((await see(id)).stage).toBe("booked");
  });
});

describe("Cancelling", () => {
  const cancel = (id: string) => request(app).patch(`${BOOKING_API}/${id}/cancel`).set(as(guest));

  it("gives everything back in time, and the team marks it as sent once", async () => {
    const id = await accepted((await half())._id);
    await pay(id, "first", 5000);
    const res = await cancel(id);
    expect(res.body.data).toMatchObject({ stage: "cancelled", refund: { amount: 5000 } });
    expect(await BookedNightModel.countDocuments()).toBe(0);

    const sent = () => request(app).patch(`${ADMIN_API}/${id}/refund-sent`).set(as(admin)).send({});
    expect((await sent()).body.data.refund.sentAt).toBeTruthy();
    expect((await sent()).status).toBe(400);
  });

  it("gives nothing back when it is too late", async () => {
    const id = await accepted((await half())._id, { checkIn: daysFromNow(10), checkOut: daysFromNow(12) });
    await pay(id, "all", 10000);
    const res = await cancel(id);
    expect(res.body.data.stage).toBe("cancelled");
    expect(res.body.data.refund).toBeUndefined();
  });

  it("costs nothing before paying, and a payment that arrives later goes back", async () => {
    const id = await accepted((await half())._id);
    await startPaying(id, "crossing");
    expect((await cancel(id)).status).toBe(200);
    khaltiSays("Completed", 5000);
    expect((await comeBack(id, "crossing")).status).toBe(409);
    expect((await BookingModel.findById(id))!.khaltiRefundsDue).toEqual(["crossing"]);
  });
});

it("reminds a guest about the rest once, a few days before it is due", async () => {
  const id = await accepted((await half())._id, { checkIn: daysFromNow(16), checkOut: daysFromNow(18) });
  await pay(id, "first", 5000);
  await remindAboutRest();
  await remindAboutRest();
  expect(mail.sendRestReminderEmail).toHaveBeenCalledTimes(1);
});
