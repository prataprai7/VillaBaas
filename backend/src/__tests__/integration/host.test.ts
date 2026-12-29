import request from "supertest";
import app from "../../app";
import { BookedNightModel } from "../../models/booked-night.model";
import { BookingModel } from "../../models/booking.model";
import { UserModel } from "../../models/user.model";
import { VillaModel } from "../../models/villa.model";
import { AUTH_API, BOOKING_API, createVilla, daysFromNow, postBooking, registerAndLogin } from "../helpers";

jest.mock("../../services/email.service", () => ({
  sendBookingCancellationEmail: jest.fn(),
  sendHostBookedEmail: jest.fn(),
  sendHostCancelledEmail: jest.fn(),
  sendHostInviteEmail: jest.fn(),
  sendHostRequestEmail: jest.fn(),
  sendHostVillaAddedEmail: jest.fn(),
  sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
  sendRequestAcceptedEmail: jest.fn(),
  sendRequestClosedEmail: jest.fn(),
  sendTeamRequestEmail: jest.fn().mockResolvedValue(undefined),
}));
import * as mail from "../../services/email.service";

const HOST_API = "/api/v1/host";
const HOST = { name: "Example Host", email: "host@example.com", phone: "+977 9800000000" };
const PASSWORD = "Newpassword1";

let admin: string;
let guest: string;

const as = (token: string) => ({ Authorization: `Bearer ${token}` });
const link = (villaId: unknown, body: object = HOST, token = admin) =>
  request(app).put(`/api/v1/admin/villas/${villaId}/host`).set(as(token)).send(body);
const logIn = (email: string, password: string) => request(app).post(`${AUTH_API}/login`).send({ email, password });
const choosePassword = (path: string) =>
  request(app).post(`${AUTH_API}${path.split("?")[0]}`).send({ password: PASSWORD, confirmPassword: PASSWORD });

/** A host who opened the invite, with their villa. */
async function hostOf(villaId: unknown, email = HOST.email) {
  const { body } = await link(villaId, { ...HOST, email });
  if (body.data.invitePath) expect((await choosePassword(body.data.invitePath)).status).toBe(200);
  return (await logIn(email, PASSWORD)).body.data.token as string;
}

const see = async (token: string) => (await request(app).get(HOST_API).set(as(token))).body.data;
const put = (token: string, path: string, body: object) => request(app).put(`${HOST_API}${path}`).set(as(token)).send(body);
const answer = (token: string, id: string, what: "accept" | "decline", body: object = {}) =>
  request(app).patch(`${HOST_API}/bookings/${id}/${what}`).set(as(token)).send(body);

const ask = async (villaId: unknown, overrides = {}, token = guest) =>
  request(app).post(`${BOOKING_API}/requests`).set(as(token)).send({
    villaId, checkIn: daysFromNow(40), checkOut: daysFromNow(42), guests: 2,
    guestName: "Test Guest", phone: "+977 9811111111", arrival: "afternoon", message: "Is there a cook?", ...overrides,
  });

const half = (overrides = {}) => createVilla({ terms: { advancePercent: 50, refundDays: 14 }, ...overrides });

beforeEach(async () => {
  jest.clearAllMocks();
  admin = await registerAndLogin("admin@example.com");
  guest = await registerAndLogin("guest@example.com");
  await UserModel.updateOne({ email: "admin@example.com" }, { role: "admin" });
});

describe("Linking a villa to a host", () => {
  it("is for the team only", async () => {
    const villa = await half();
    expect((await link(villa._id, HOST, guest)).status).toBe(403);
    expect((await request(app).get(HOST_API).set(as(guest))).status).toBe(403);
  });

  it("makes an account that opens with the link from the email", async () => {
    const villa = await half();
    const { body } = await link(villa._id);
    expect(body.data).toMatchObject({ host: { active: false, email: HOST.email }, emailSent: true });
    expect(mail.sendHostInviteEmail).toHaveBeenCalledWith(HOST.email, HOST.name, villa.name, body.data.invitePath);

    await choosePassword(body.data.invitePath);
    const login = (await logIn(HOST.email, PASSWORD)).body.data;
    expect(login.user).toMatchObject({ firstName: "Example", lastName: "Host", role: "user", isHost: true });
    expect((await see(login.token)).villas).toHaveLength(1);
    const now = await request(app).get(`/api/v1/admin/villas/${villa._id}/host`).set(as(admin));
    expect(now.body.data).toEqual({ ...HOST, active: true });
  });

  it("doesn't trust an account that someone else made with the host's email", async () => {
    const stranger = await registerAndLogin(HOST.email);
    const villa = await half();
    const { invitePath } = (await link(villa._id)).body.data;
    expect((await request(app).get(HOST_API).set(as(stranger))).status).toBe(403);

    // Token times are whole seconds.
    await new Promise((done) => setTimeout(done, 1100));
    await choosePassword(invitePath);
    expect((await request(app).get(HOST_API).set(as(stranger))).status).toBe(401);
    expect((await logIn(HOST.email, "password123")).status).toBe(400);
  });

  it("doesn't let that account carry the villa over to another email", async () => {
    const stranger = await registerAndLogin(HOST.email);
    const villa = await half();
    const { invitePath } = (await link(villa._id)).body.data;
    await request(app).put(`${AUTH_API}/update`).set(as(stranger)).send({ email: "stranger@example.com" });

    expect((await VillaModel.findById(villa._id).select("+ownerId"))!.ownerId).toBeUndefined();
    expect((await choosePassword(invitePath)).status).toBe(400);
  });

  it("adds a second villa without a new password, and takes one away", async () => {
    const [first, second] = [await half(), await half({ name: "Second Villa" })];
    const host = await hostOf(first._id);
    const { body } = await link(second._id);
    expect(body.data.invitePath).toBeUndefined();
    expect((await see(host)).villas.map((v: any) => v.name)).toEqual(["Second Villa", "Sunset Villa"]);

    await request(app).delete(`/api/v1/admin/villas/${first._id}/host`).set(as(admin));
    expect((await see(host)).villas).toHaveLength(1);
  });

  it("can't be done through the profile, and visitors never see the host", async () => {
    const villa = await half();
    await hostOf(villa._id);
    await request(app).put(`${AUTH_API}/update`).set(as(guest)).send({ hostSince: new Date(), confirmedEmail: "guest@example.com" });
    expect((await request(app).get(HOST_API).set(as(guest))).status).toBe(403);

    for (const path of ["", `/${villa._id}`]) {
      const shown = JSON.stringify((await request(app).get(`/api/v1/villas${path}`)).body);
      expect(shown).not.toMatch(/ownerId|9800000000/);
    }
  });
});

describe("Requests", () => {
  it("shows what the host gets, and the phone number only after a yes", async () => {
    const villa = await half();
    const host = await hostOf(villa._id);
    const id = (await ask(villa._id)).body.data._id;
    expect(mail.sendHostRequestEmail).toHaveBeenCalledTimes(1);

    let [booking] = (await see(host)).bookings;
    expect(booking).toMatchObject({ stage: "requested", guestName: "Test Guest", total: 10000, fee: 1000, net: 9000, message: "Is there a cook?" });
    expect(JSON.stringify(booking)).not.toMatch(/9811111111|guest@example/);

    expect((await answer(host, id, "accept")).status).toBe(200);
    [booking] = (await see(host)).bookings;
    expect(booking).toMatchObject({ stage: "confirmed", phone: "+977 9811111111" });
    expect((await BookingModel.findById(id))!.host).toMatchObject({ name: HOST.name, phone: HOST.phone });
    expect(mail.sendRequestAcceptedEmail).toHaveBeenCalledTimes(1);
  });

  it("asks for the advance and refund rule only when the villa has none", async () => {
    const villa = await createVilla();
    const host = await hostOf(villa._id);
    const id = (await ask(villa._id)).body.data._id;
    expect((await answer(host, id, "accept")).status).toBe(400);
    expect((await answer(host, id, "accept", { advance: 3000, refundDays: 7 })).status).toBe(200);
  });

  it("tells the guest why the host said no", async () => {
    const villa = await half();
    const host = await hostOf(villa._id);
    const id = (await ask(villa._id)).body.data._id;
    expect((await answer(host, id, "decline")).status).toBe(400);
    expect((await answer(host, id, "decline", { reason: "repairs" })).status).toBe(200);
    const seen = await request(app).get(`${BOOKING_API}/${id}`).set(as(guest));
    expect(seen.body.data).toMatchObject({ stage: "declined", request: { declineReason: "repairs" } });
  });

  it("keeps hosts out of each other's villas", async () => {
    const [mine, theirs] = [await half(), await half({ name: "Other Villa" })];
    const host = await hostOf(mine._id);
    await hostOf(theirs._id, "other-host@example.com");
    const id = (await ask(theirs._id)).body.data._id;

    expect((await see(host)).bookings).toHaveLength(0);
    expect((await answer(host, id, "accept")).status).toBe(404);
    expect((await answer(host, id, "decline", { reason: "dates" })).status).toBe(404);
    expect((await put(host, `/villas/${theirs._id}/nights`, { open: false, nights: [daysFromNow(5)], reason: "own" })).status).toBe(404);
    expect((await put(host, `/villas/${theirs._id}/prices`, { price: 9000, weekendDays: [], guestsIncluded: 2 })).status).toBe(404);
  });

  it("leaves out stays from the app that were never paid, and shows those paid at the villa as booked", async () => {
    const villa = await half();
    const host = await hostOf(villa._id);
    await postBooking(guest, { villaId: villa._id, checkIn: daysFromNow(10), checkOut: daysFromNow(12), guests: 2 });
    let seen = await see(host);
    expect(seen.bookings).toHaveLength(0);
    expect(seen.villas[0].held).toEqual([daysFromNow(10), daysFromNow(11)]);

    await postBooking(guest, { villaId: villa._id, checkIn: daysFromNow(20), checkOut: daysFromNow(22), guests: 2, paymentMethod: "cash" });
    seen = await see(host);
    expect(seen.bookings).toHaveLength(1);
    expect(seen.bookings[0]).toMatchObject({ stage: "booked", paysAtVilla: true, guestName: "Test User" });
  });
});

describe("Nights and prices", () => {
  const nights = [40, 41].map(daysFromNow);

  it("blocks nights for guests and opens them again", async () => {
    const villa = await half();
    const host = await hostOf(villa._id);
    const save = (body: object) => put(host, `/villas/${villa._id}/nights`, body);

    expect((await save({ open: false, nights, reason: "repairs" })).status).toBe(200);
    expect((await save({ open: false, nights: [nights[1]], reason: "own" })).status).toBe(200);
    expect((await see(host)).villas[0].blocked).toEqual([
      { night: nights[0], reason: "repairs" },
      { night: nights[1], reason: "own" },
    ]);
    const taken = await request(app).get(`/api/v1/villas/${villa._id}/taken-nights?from=${nights[0]}&to=${daysFromNow(45)}`);
    expect(taken.body.data).toEqual(nights);
    expect((await ask(villa._id)).status).toBe(409);

    expect((await save({ open: true, nights })).status).toBe(200);
    expect((await ask(villa._id)).status).toBe(201);
  });

  it("never blocks a night a guest has, and never gives a blocked night to a guest", async () => {
    const villa = await half();
    const host = await hostOf(villa._id);
    const first = (await ask(villa._id)).body.data._id;
    await answer(host, first, "accept");
    const both = await put(host, `/villas/${villa._id}/nights`, { open: false, nights: [daysFromNow(39), nights[0]], reason: "own" });
    expect(both.status).toBe(409);
    expect(await BookedNightModel.countDocuments({ blocked: { $exists: true } })).toBe(0);
    await put(host, `/villas/${villa._id}/nights`, { open: true, nights });
    expect(await BookedNightModel.countDocuments({ bookingId: first })).toBe(2);

    const later = (await ask(villa._id, { checkIn: daysFromNow(60), checkOut: daysFromNow(62) })).body.data._id;
    await put(host, `/villas/${villa._id}/nights`, { open: false, nights: [daysFromNow(61)], reason: "elsewhere" });
    expect((await answer(host, later, "accept")).status).toBe(409);
    expect(await BookedNightModel.countDocuments({ blocked: "elsewhere" })).toBe(1);
  });

  it("lets only one of a block and a booking win", async () => {
    const villa = await half();
    const host = await hostOf(villa._id);
    const id = (await ask(villa._id)).body.data._id;
    const [yes, block] = await Promise.all([
      answer(host, id, "accept"),
      put(host, `/villas/${villa._id}/nights`, { open: false, nights, reason: "own" }),
    ]);
    expect([yes.status, block.status].sort()).toEqual([200, 409]);
    const guests = await BookedNightModel.countDocuments({ bookingId: id });
    expect(guests).toBe(yes.status === 200 ? 2 : 0);
    expect(await BookedNightModel.countDocuments()).toBe(2);
  });

  it("charges a night's own price, and only for new requests", async () => {
    const villa = await half();
    const host = await hostOf(villa._id);
    const before = (await ask(villa._id)).body.data._id;
    const save = (body: object) => put(host, `/villas/${villa._id}/nights`, { open: true, nights: [nights[0]], ...body });

    expect((await save({ price: 500 })).status).toBe(400);
    expect((await save({ price: 8000 })).status).toBe(200);
    expect((await save({ price: 9000 })).status).toBe(200);
    const other = await registerAndLogin("other@example.com");
    expect((await ask(villa._id, {}, other)).body.data.totalPrice).toBe(14000);
    expect((await BookingModel.findById(before))!.totalPrice).toBe(10000);

    await save({ price: "usual" });
    expect((await VillaModel.findById(villa._id))!.nightPrices).toHaveLength(0);
    await save({ price: 5000 });
    expect((await VillaModel.findById(villa._id))!.nightPrices).toHaveLength(0);
  });

  it("saves usual prices with weekend nights and extra guests", async () => {
    const villa = await half();
    const host = await hostOf(villa._id);
    const save = (body: object) => put(host, `/villas/${villa._id}/prices`, { price: 6000, weekendDays: [5, 6], guestsIncluded: 2, ...body });

    expect((await save({})).status).toBe(400);
    expect((await save({ weekendPrice: 8000, guestsIncluded: 7 })).status).toBe(400);
    expect((await save({ weekendPrice: 8000, extraGuestPrice: 500 })).status).toBe(200);
    // Seven nights are five usual ones and a weekend, whatever day they start on.
    const week = await ask(villa._id, { checkOut: daysFromNow(47), guests: 4 });
    expect(week.body.data.totalPrice).toBe(5 * 6000 + 2 * 8000 + 7 * 2 * 500);
  });

  it("refuses past nights", async () => {
    const villa = await half();
    const host = await hostOf(villa._id);
    const res = await put(host, `/villas/${villa._id}/nights`, { open: false, nights: [daysFromNow(-2)], reason: "own" });
    expect(res.status).toBe(400);
  });
});

it("tells the host when a guest cancels", async () => {
  const villa = await half();
  await hostOf(villa._id);
  const id = (await ask(villa._id)).body.data._id;
  await request(app).patch(`${BOOKING_API}/${id}/cancel`).set(as(guest));
  expect(mail.sendHostCancelledEmail).toHaveBeenCalledTimes(1);
});
