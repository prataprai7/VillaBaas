import request from "supertest";
import app from "../../app";
import { BookingModel } from "../../models/booking.model";
import { BookedNightModel } from "../../models/booked-night.model";
import { VillaModel } from "../../models/villa.model";
import { BOOKING_API as API, createVilla, daysFromNow, postBooking, registerAndLogin } from "../helpers";

jest.mock("../../services/email.service", () => ({
  sendBookingConfirmationEmail: jest.fn(),
  sendBookingCancellationEmail: jest.fn(),
}));

let villaId: string;

beforeEach(async () => {
  villaId = (await createVilla())._id.toString();
});

function makeBookingPayload(overrides = {}) {
  return {
    villaId,
    checkIn: daysFromNow(30),
    checkOut: daysFromNow(34),
    guests: 4,
    ...overrides,
  };
}

describe("Bookings - Create", () => {
  it("rejects creating a booking without auth token", async () => {
    const res = await request(app).post(API).send(makeBookingPayload());

    expect(res.status).toBe(401);
  });

  it("creates a booking successfully with a valid token", async () => {
    const token = await registerAndLogin("booker1@example.com");

    const res = await request(app)
      .post(API)
      .set("Authorization", `Bearer ${token}`)
      .send(makeBookingPayload());

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.nights).toBe(4);
    expect(res.body.data.totalPrice).toBe(20000);
    expect(res.body.data.status).toBe("unpaid");
  });

  it("rejects a booking where check-out is before check-in", async () => {
    const token = await registerAndLogin("booker2@example.com");

    const res = await request(app)
      .post(API)
      .set("Authorization", `Bearer ${token}`)
      .send(makeBookingPayload({ checkIn: daysFromNow(40), checkOut: daysFromNow(35) }));

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/check-out must be after check-in/i);
  });
});

describe("Bookings - Get my bookings", () => {
  it("only returns bookings belonging to the logged-in user", async () => {
    const tokenA = await registerAndLogin("usera@example.com");
    const tokenB = await registerAndLogin("userb@example.com");

    await postBooking(tokenA, makeBookingPayload({ checkIn: daysFromNow(10), checkOut: daysFromNow(12) }));
    await postBooking(tokenB, makeBookingPayload({ checkIn: daysFromNow(20), checkOut: daysFromNow(22) }));
    await postBooking(tokenB, makeBookingPayload({ checkIn: daysFromNow(30), checkOut: daysFromNow(32) }));

    const res = await request(app).get(`${API}/my`).set("Authorization", `Bearer ${tokenB}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
  });
});

describe("Bookings - Get by id", () => {
  it("returns a booking by id for its owner", async () => {
    const token = await registerAndLogin("owner@example.com");
    const created = await request(app)
      .post(API)
      .set("Authorization", `Bearer ${token}`)
      .send(makeBookingPayload());

    const res = await request(app)
      .get(`${API}/${created.body.data._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(created.body.data._id);
  });

  it("returns 403 when a different user tries to access someone else's booking", async () => {
    const ownerToken = await registerAndLogin("realowner@example.com");
    const intruderToken = await registerAndLogin("intruder@example.com");

    const created = await request(app)
      .post(API)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send(makeBookingPayload());

    const res = await request(app)
      .get(`${API}/${created.body.data._id}`)
      .set("Authorization", `Bearer ${intruderToken}`);

    expect(res.status).toBe(403);
  });
});

describe("Bookings - Price and villa checks", () => {
  it("uses the villa's own price and details, whatever the request says", async () => {
    const token = await registerAndLogin("price@example.com");
    const res = await postBooking(token, makeBookingPayload({
      pricePerNight: 1, totalPrice: 1, villaName: "Other", status: "paid", khaltiPidxs: ["x"],
    }));

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      pricePerNight: 5000, totalPrice: 20000, villaName: "Sunset Villa", status: "unpaid", khaltiPidxs: [],
    });
  });

  it("still accepts clients that send the villa's name instead of its id", async () => {
    const token = await registerAndLogin("oldclient@example.com");
    const res = await postBooking(token, makeBookingPayload({
      villaId: undefined, villaName: "Sunset Villa", villaType: "Villa",
      location: "Pokhara", image: "/uploads/sunset.jpg", pricePerNight: 5000,
    }));

    expect(res.status).toBe(201);
    expect(res.body.data.villaId).toBe(villaId);
  });

  it("rejects a villa name that does not exist or fits two villas", async () => {
    const token = await registerAndLogin("names@example.com");
    const byName = (villaName: string) =>
      postBooking(token, makeBookingPayload({ villaId: undefined, villaName, location: "Pokhara" }));

    expect((await byName("Nowhere")).status).toBe(404);
    await createVilla();
    expect((await byName("Sunset Villa")).status).toBe(404);
  });

  it("rejects hidden villas, too many guests, past dates and very long stays", async () => {
    const token = await registerAndLogin("limits@example.com");
    const hidden = await createVilla({ name: "Hidden", isActive: false });

    expect((await postBooking(token, makeBookingPayload({ villaId: hidden._id }))).status).toBe(404);
    expect((await postBooking(token, makeBookingPayload({ guests: 7 }))).status).toBe(400);
    expect((await postBooking(token, makeBookingPayload({ guests: 0 }))).status).toBe(400);
    expect((await postBooking(token, makeBookingPayload({ checkIn: daysFromNow(-3) }))).status).toBe(400);
    expect((await postBooking(token, makeBookingPayload({ checkOut: daysFromNow(300) }))).status).toBe(400);
    expect((await postBooking(token, makeBookingPayload({ checkIn: "soon" }))).status).toBe(400);
    expect(await BookingModel.countDocuments()).toBe(0);
  });

  it("reads a phone's midnight in Nepal as the same calendar day", async () => {
    const token = await registerAndLogin("phone@example.com");
    const res = await postBooking(token, makeBookingPayload({
      checkIn: `${daysFromNow(29)}T18:15:00.000Z`,
      checkOut: `${daysFromNow(33)}T18:15:00.000Z`,
    }));

    expect(res.body.data.checkIn).toBe(`${daysFromNow(30)}T00:00:00.000Z`);
    expect(res.body.data.nights).toBe(4);
  });
});

describe("Bookings - Double booking", () => {
  it("rejects dates that overlap another guest's, but allows back-to-back stays", async () => {
    const tokenA = await registerAndLogin("a@example.com");
    const tokenB = await registerAndLogin("b@example.com");
    expect((await postBooking(tokenA, makeBookingPayload())).status).toBe(201);

    const overlapping = await postBooking(tokenB, makeBookingPayload({
      checkIn: daysFromNow(32), checkOut: daysFromNow(36),
    }));
    expect(overlapping.status).toBe(409);

    // The failed attempt must not keep the nights it could have had.
    expect(await BookedNightModel.countDocuments()).toBe(4);
    const backToBack = await postBooking(tokenB, makeBookingPayload({
      checkIn: daysFromNow(34), checkOut: daysFromNow(36),
    }));
    expect(backToBack.status).toBe(201);
  });

  it("allows the same dates in a different villa", async () => {
    const tokenA = await registerAndLogin("a@example.com");
    const tokenB = await registerAndLogin("b@example.com");
    const other = await createVilla({ name: "Other Villa" });

    expect((await postBooking(tokenA, makeBookingPayload())).status).toBe(201);
    expect((await postBooking(tokenB, makeBookingPayload({ villaId: other._id }))).status).toBe(201);
  });

  it("lets only one guest win when many book at the same moment", async () => {
    const tokens = await Promise.all(
      Array.from({ length: 8 }, (_, i) => registerAndLogin(`rush${i}@example.com`))
    );
    const results = await Promise.all(tokens.map((token) => postBooking(token, makeBookingPayload())));

    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409)).toHaveLength(7);
    expect(await BookingModel.countDocuments()).toBe(1);
  });

  it("frees unpaid dates once the hold runs out", async () => {
    const tokenA = await registerAndLogin("a@example.com");
    const tokenB = await registerAndLogin("b@example.com");
    await postBooking(tokenA, makeBookingPayload());
    await BookedNightModel.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });

    expect((await postBooking(tokenB, makeBookingPayload())).status).toBe(201);
  });

  it("lets a guest start again without being blocked by their own unpaid attempt", async () => {
    const token = await registerAndLogin("again@example.com");
    await postBooking(token, makeBookingPayload());

    expect((await postBooking(token, makeBookingPayload())).status).toBe(201);
  });

  it("keeps the dates of a pay-at-property booking until it is cancelled", async () => {
    const tokenA = await registerAndLogin("a@example.com");
    const tokenB = await registerAndLogin("b@example.com");
    const created = await postBooking(tokenA, makeBookingPayload({ paymentMethod: "cash" }));

    expect(created.body.data).toMatchObject({ status: "unpaid", paymentMethod: "cash" });
    expect((await BookedNightModel.findOne())!.expiresAt).toBeNull();
    expect((await postBooking(tokenB, makeBookingPayload())).status).toBe(409);

    await request(app)
      .patch(`${API}/${created.body.data._id}/cancel`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect((await postBooking(tokenB, makeBookingPayload())).status).toBe(201);
  });

  it("respects paid bookings made before villas were linked", async () => {
    const villa = (await VillaModel.findById(villaId))!;
    await BookingModel.create({
      userId: villa._id, villaName: villa.name, villaType: villa.type, location: villa.location,
      image: villa.img, checkIn: daysFromNow(33), checkOut: daysFromNow(35), guests: 2,
      pricePerNight: 5000, totalPrice: 10000, nights: 2, status: "paid",
    });
    const token = await registerAndLogin("newer@example.com");

    expect((await postBooking(token, makeBookingPayload())).status).toBe(409);
    expect((await postBooking(token, makeBookingPayload({ checkOut: daysFromNow(33) }))).status).toBe(201);
  });
});

describe("Bookings - Pay", () => {
  it("never marks a booking as paid without a confirmed payment", async () => {
    const token = await registerAndLogin("payer@example.com");
    const created = await postBooking(token, makeBookingPayload());

    const res = await request(app)
      .patch(`${API}/${created.body.data._id}/pay`)
      .set("Authorization", `Bearer ${token}`)
      .send({ paymentMethod: "khalti" });

    expect(res.status).toBe(400);
    expect((await BookingModel.findById(created.body.data._id))!.status).toBe("unpaid");
  });
});

describe("Bookings - Cancel", () => {
  it("cancels an unpaid booking successfully", async () => {
    const token = await registerAndLogin("canceller@example.com");
    const created = await request(app)
      .post(API)
      .set("Authorization", `Bearer ${token}`)
      .send(makeBookingPayload());

    const res = await request(app)
      .patch(`${API}/${created.body.data._id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("cancelled");
  });

  it("rejects cancelling an already-paid booking", async () => {
    const token = await registerAndLogin("canceller2@example.com");
    const created = await request(app)
      .post(API)
      .set("Authorization", `Bearer ${token}`)
      .send(makeBookingPayload());

    await BookingModel.updateOne({ _id: created.body.data._id }, { status: "paid" });

    const res = await request(app)
      .patch(`${API}/${created.body.data._id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/cannot cancel a paid booking/i);
  });
});