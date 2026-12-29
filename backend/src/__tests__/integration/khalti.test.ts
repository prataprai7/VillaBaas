import request from "supertest";
import app from "../../app";
import { BookingModel } from "../../models/booking.model";
import { BookedNightModel } from "../../models/booked-night.model";
import { VillaModel } from "../../models/villa.model";
import { BOOKING_API, KHALTI_API, createVilla, daysFromNow, postBooking, registerAndLogin } from "../helpers";

jest.mock("../../services/khalti.service", () => ({
  initiateKhaltiPayment: jest.fn(),
  lookupKhaltiPayment: jest.fn(),
}));

jest.mock("../../services/email.service", () => ({
  sendBookingConfirmationEmail: jest.fn(),
  sendBookingCancellationEmail: jest.fn(),
}));

import { initiateKhaltiPayment, lookupKhaltiPayment } from "../../services/khalti.service";

const mockInitiate = initiateKhaltiPayment as jest.Mock;
const mockLookup = lookupKhaltiPayment as jest.Mock;

async function createBooking(token: string, overrides = {}) {
  const villa = (await VillaModel.findOne()) ?? (await createVilla());
  const res = await postBooking(token, {
    villaId: villa._id,
    checkIn: daysFromNow(30),
    checkOut: daysFromNow(34),
    guests: 4,
    ...overrides,
  });
  return res.body.data;
}

async function startPayment(token: string, bookingId: string, pidx: string) {
  mockInitiate.mockResolvedValueOnce({
    pidx, payment_url: `https://dev.khalti.com/pay/${pidx}`, expires_at: "", expires_in: 3600,
  });
  return request(app)
    .post(`${KHALTI_API}/initiate`)
    .set("Authorization", `Bearer ${token}`)
    .send({ bookingId });
}

function verify(token: string, bookingId: string, pidx: string) {
  return request(app)
    .get(`${KHALTI_API}/verify`)
    .query({ pidx, bookingId })
    .set("Authorization", `Bearer ${token}`);
}

function khaltiSays(overrides = {}) {
  mockLookup.mockResolvedValue({
    pidx: "any", total_amount: 2000000, status: "Completed",
    transaction_id: "txn", fee: 0, refunded: false, ...overrides,
  });
}

beforeEach(() => {
  mockInitiate.mockReset();
  mockLookup.mockReset();
});

describe("Khalti - Initiate", () => {
  it("initiates a payment successfully for an unpaid booking", async () => {
    const token = await registerAndLogin("khalti1@example.com");
    const booking = await createBooking(token);

    mockInitiate.mockResolvedValue({
      pidx: "test-pidx-123",
      payment_url: "https://dev.khalti.com/pay/test-pidx-123",
      expires_at: "2026-09-01T00:00:00Z",
      expires_in: 1800,
    });

    const res = await request(app)
      .post(`${KHALTI_API}/initiate`)
      .set("Authorization", `Bearer ${token}`)
      .send({ bookingId: booking._id });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.pidx).toBe("test-pidx-123");
    expect(mockInitiate).toHaveBeenCalledTimes(1);
  });

  it("rejects initiate without a bookingId", async () => {
    const token = await registerAndLogin("khalti2@example.com");

    const res = await request(app)
      .post(`${KHALTI_API}/initiate`)
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/bookingid is required/i);
  });

  it("rejects initiating payment for an already-paid booking", async () => {
    const token = await registerAndLogin("khalti3@example.com");
    const booking = await createBooking(token);

    await BookingModel.updateOne({ _id: booking._id }, { status: "paid" });

    const res = await request(app)
      .post(`${KHALTI_API}/initiate`)
      .set("Authorization", `Bearer ${token}`)
      .send({ bookingId: booking._id });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/not payable/i);
  });

  it("rejects initiating payment for someone else's booking", async () => {
    const ownerToken = await registerAndLogin("khaltiowner@example.com");
    const intruderToken = await registerAndLogin("khaltiintruder@example.com");
    const booking = await createBooking(ownerToken);

    const res = await request(app)
      .post(`${KHALTI_API}/initiate`)
      .set("Authorization", `Bearer ${intruderToken}`)
      .send({ bookingId: booking._id });

    expect(res.status).toBe(403);
  });
});

describe("Khalti - Verify", () => {
  it("marks the booking as paid when Khalti confirms Completed with matching amount", async () => {
    const token = await registerAndLogin("khaltiverify1@example.com");
    const booking = await createBooking(token); // totalPrice = 5000 * 4 = 20000

    await startPayment(token, booking._id, "test-pidx-456");
    mockLookup.mockResolvedValue({
      pidx: "test-pidx-456",
      total_amount: 2000000, // paisa -> 20000 NPR
      status: "Completed",
      transaction_id: "txn-123",
      fee: 0,
      refunded: false,
    });

    const res = await request(app)
      .get(`${KHALTI_API}/verify`)
      .query({ pidx: "test-pidx-456", bookingId: booking._id })
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("paid");
  });

  it("does not mark as paid when Khalti status is not Completed", async () => {
    const token = await registerAndLogin("khaltiverify2@example.com");
    const booking = await createBooking(token);

    await startPayment(token, booking._id, "test-pidx-789");
    mockLookup.mockResolvedValue({
      pidx: "test-pidx-789",
      total_amount: 2000000,
      status: "Pending",
      transaction_id: null,
      fee: 0,
      refunded: false,
    });

    const res = await request(app)
      .get(`${KHALTI_API}/verify`)
      .query({ pidx: "test-pidx-789", bookingId: booking._id })
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("Pending");
    expect(res.body.message).toMatch(/not completed/i);
  });

  it("rejects verify when the confirmed amount doesn't match the booking total", async () => {
    const token = await registerAndLogin("khaltiverify3@example.com");
    const booking = await createBooking(token); // totalPrice = 20000

    await startPayment(token, booking._id, "test-pidx-mismatch");
    mockLookup.mockResolvedValue({
      pidx: "test-pidx-mismatch",
      total_amount: 500000, // 5000 NPR, doesn't match 20000
      status: "Completed",
      transaction_id: "txn-456",
      fee: 0,
      refunded: false,
    });

    const res = await request(app)
      .get(`${KHALTI_API}/verify`)
      .query({ pidx: "test-pidx-mismatch", bookingId: booking._id })
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/does not match booking total/i);
  });

  it("rejects verify without pidx or bookingId", async () => {
    const token = await registerAndLogin("khaltiverify4@example.com");

    const res = await request(app)
      .get(`${KHALTI_API}/verify`)
      .query({ pidx: "only-pidx" })
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/pidx and bookingid are required/i);
  });

  it("rejects verify when the booking was already paid", async () => {
    const token = await registerAndLogin("khaltiverify5@example.com");
    const booking = await createBooking(token);

    await startPayment(token, booking._id, "pidx-first");
    await startPayment(token, booking._id, "pidx-second");
    mockLookup.mockResolvedValue({
      pidx: "pidx-first",
      total_amount: 2000000,
      status: "Completed",
      transaction_id: "txn-1",
      fee: 0,
      refunded: false,
    });

    await request(app)
      .get(`${KHALTI_API}/verify`)
      .query({ pidx: "pidx-first", bookingId: booking._id })
      .set("Authorization", `Bearer ${token}`);

    const res = await request(app)
      .get(`${KHALTI_API}/verify`)
      .query({ pidx: "pidx-second", bookingId: booking._id })
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already been paid/i);
  });
});

describe("Khalti - One payment, one booking", () => {
  it("refuses a payment that was started for a different booking", async () => {
    const token = await registerAndLogin("reuse@example.com");
    const first = await createBooking(token);
    const second = await createBooking(token, { checkIn: daysFromNow(50), checkOut: daysFromNow(54) });
    await startPayment(token, first._id, "pidx-a");
    khaltiSays();

    expect((await verify(token, first._id, "pidx-a")).body.data.status).toBe("paid");
    const res = await verify(token, second._id, "pidx-a");

    expect(res.status).toBe(400);
    expect((await BookingModel.findById(second._id))!.status).toBe("unpaid");
  });

  it("returns the booking again when the guest reloads the return page", async () => {
    const token = await registerAndLogin("reload@example.com");
    const booking = await createBooking(token);
    await startPayment(token, booking._id, "pidx-a");
    khaltiSays();

    const results = await Promise.all([1, 2, 3].map(() => verify(token, booking._id, "pidx-a")));
    results.push(await verify(token, booking._id, "pidx-a"));

    results.forEach((res) => expect(res.body.data).toMatchObject({ _id: booking._id, status: "paid" }));
    expect((await BookingModel.findById(booking._id))!.khaltiRefundsDue).toEqual([]);
  });

  it("does not accept a refunded payment", async () => {
    const token = await registerAndLogin("refunded@example.com");
    const booking = await createBooking(token);
    await startPayment(token, booking._id, "pidx-a");
    khaltiSays({ refunded: true });

    await verify(token, booking._id, "pidx-a");
    expect((await BookingModel.findById(booking._id))!.status).toBe("unpaid");
  });
});

describe("Khalti - Holding dates while paying", () => {
  it("keeps the dates past the payment link's lifetime, then for good once paid", async () => {
    const token = await registerAndLogin("hold@example.com");
    const booking = await createBooking(token);
    await startPayment(token, booking._id, "pidx-a");

    const held = (await BookedNightModel.findOne())!.expiresAt!;
    expect(held.getTime()).toBeGreaterThan(Date.now() + 3600 * 1000);

    khaltiSays();
    await verify(token, booking._id, "pidx-a");
    expect(await BookedNightModel.countDocuments({ expiresAt: null })).toBe(4);
  });

  it("will not start a payment when someone else has taken the dates since", async () => {
    const slow = await registerAndLogin("slow@example.com");
    const fast = await registerAndLogin("fast@example.com");
    const booking = await createBooking(slow);
    await BookedNightModel.updateMany({}, { expiresAt: new Date(0) });
    await createBooking(fast);

    const res = await startPayment(slow, booking._id, "pidx-a");
    expect(res.status).toBe(409);
    expect(mockInitiate).not.toHaveBeenCalled();
  });

  it("records a refund when a late payment arrives for dates that are gone", async () => {
    const slow = await registerAndLogin("slow@example.com");
    const fast = await registerAndLogin("fast@example.com");
    const booking = await createBooking(slow);
    await startPayment(slow, booking._id, "pidx-late");
    await BookedNightModel.updateMany({}, { expiresAt: new Date(0) });
    const winner = await createBooking(fast);
    khaltiSays();

    const res = await verify(slow, booking._id, "pidx-late");

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/refund/i);
    const saved = (await BookingModel.findById(booking._id))!;
    expect(saved.status).toBe("unpaid");
    expect(saved.khaltiRefundsDue).toEqual(["pidx-late"]);
    expect(await BookedNightModel.countDocuments({ bookingId: winner._id })).toBe(4);
  });

  it("records a refund when the booking was cancelled during payment", async () => {
    const token = await registerAndLogin("cancelled@example.com");
    const booking = await createBooking(token);
    await startPayment(token, booking._id, "pidx-a");
    await request(app).patch(`${BOOKING_API}/${booking._id}/cancel`).set("Authorization", `Bearer ${token}`);
    khaltiSays();

    expect((await verify(token, booking._id, "pidx-a")).status).toBe(409);
    const saved = (await BookingModel.findById(booking._id))!;
    expect(saved.status).toBe("cancelled");
    expect(saved.khaltiRefundsDue).toEqual(["pidx-a"]);
    expect(await BookedNightModel.countDocuments()).toBe(0);
  });

  it("will not take payment for a booking from before prices were checked", async () => {
    const token = await registerAndLogin("legacy@example.com");
    const booking = await createBooking(token);
    await BookingModel.updateOne({ _id: booking._id }, { $unset: { villaId: "" } });

    expect((await startPayment(token, booking._id, "pidx-a")).status).toBe(400);
  });
});
