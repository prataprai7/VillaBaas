import request from "supertest";
import app from "../../app";
import { BookingModel } from "../../models/booking.model";
import { ListingModel } from "../../models/listing.model";
import { UserModel } from "../../models/user.model";
import { VillaPhotoModel } from "../../models/villa-photo.model";
import { VillaModel } from "../../models/villa.model";
import { AUTH_API, BOOKING_API, createVilla, daysFromNow, registerAndLogin } from "../helpers";

jest.mock("../../services/email.service", () => ({
  sendHostRequestEmail: jest.fn(),
  sendListingApprovedEmail: jest.fn(),
  sendListingChangesEmail: jest.fn(),
  sendRequestAcceptedEmail: jest.fn(),
  sendTeamListingEmail: jest.fn().mockResolvedValue(undefined),
  sendTeamRequestEmail: jest.fn().mockResolvedValue(undefined),
}));
import * as mail from "../../services/email.service";

const LISTINGS = "/api/v1/host/listings";
const TEAM = "/api/v1/admin/listings";
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from("a small photo")]);

let admin: string;
let host: string;

const as = (token: string) => ({ Authorization: `Bearer ${token}` });
const get = (token: string, path: string) => request(app).get(path).set(as(token));
const post = (token: string, path: string, body: object = {}) => request(app).post(path).set(as(token)).send(body);
const put = (token: string, path: string, body: object) => request(app).put(path).set(as(token)).send(body);
const upload = (token: string, path: string, data = JPEG) =>
  request(app).post(`${path}/photos`).set(as(token)).attach("photo", data, { filename: "a.jpg", contentType: "image/jpeg" });

const DETAILS = {
  name: "Orchard House",
  place: "pokhara",
  area: "Sarangkot",
  exactAddress: "Ward 18, above the temple",
  description: "A quiet house between the orange trees, with a view of the lake.",
  guests: 6, rooms: 3, beds: 4, baths: 2,
  amenities: ["Garden", "Wi-Fi"],
  rules: { children: true, pets: false, smoking: false, parties: false },
  otherRules: ["Shoes off inside"],
  checkIn: "14:00", checkOut: "11:00",
  prices: { price: 10000, weekendDays: [5, 6], weekendPrice: 14000, guestsIncluded: 2, extraGuestPrice: 500 },
  advancePercent: 50, refundDays: 14,
  hostName: "Example Host", hostPhone: "+977 9800000000",
};

const start = async (token = host) => (await post(token, LISTINGS)).body.data._id as string;

/** A listing that is complete, with five photos. */
async function filled(token = host, overrides = {}) {
  const id = await start(token);
  const photos: string[] = [];
  for (let i = 0; i < 5; i++) photos.push((await upload(token, `${LISTINGS}/${id}`)).body.data.url);
  expect((await put(token, `${LISTINGS}/${id}`, { ...DETAILS, photos, ...overrides })).status).toBe(200);
  return { id, photos };
}
const sentAt = async (id: string) => (await ListingModel.findById(id))!.sentAt;
const approve = async (id: string) => post(admin, `${TEAM}/${id}/approve`, { sentAt: await sentAt(id) });

async function approved(token = host) {
  const listing = await filled(token);
  await post(token, `${LISTINGS}/${listing.id}/send`);
  const { villaId } = (await approve(listing.id)).body.data;
  return { ...listing, villaId: villaId as string };
}

beforeEach(async () => {
  jest.clearAllMocks();
  admin = await registerAndLogin("admin@example.com");
  host = await registerAndLogin("host@example.com");
  await UserModel.updateOne({ email: "admin@example.com" }, { role: "admin" });
});

describe("Filling in a villa", () => {
  it("keeps what is there so far, and empties what is taken out", async () => {
    const id = await start();
    expect((await put(host, `${LISTINGS}/${id}`, { name: "Orch", guests: 4 })).status).toBe(200);
    expect((await put(host, `${LISTINGS}/${id}`, { name: "Orchard" })).status).toBe(200);
    const [listing] = (await get(host, LISTINGS)).body.data;
    expect(listing).toMatchObject({ _id: id, state: "draft", name: "Orchard" });
    expect(listing.guests).toBeUndefined();
    expect(listing.ownerId).toBeUndefined();
  });

  it("opens the host pages in the menu, and has a limit", async () => {
    expect((await get(host, `${AUTH_API}/whoami`)).body.data.isHost).toBe(false);
    for (let i = 0; i < 3; i++) await start();
    expect((await post(host, LISTINGS)).status).toBe(409);
    expect((await get(host, `${AUTH_API}/whoami`)).body.data.isHost).toBe(true);
    expect((await get(host, "/api/v1/host")).status).toBe(403);
  });

  it("is private to who started it", async () => {
    const id = await start();
    const other = await registerAndLogin("other@example.com");
    expect((await request(app).get(LISTINGS)).status).toBe(401);
    expect((await get(other, LISTINGS)).body.data).toEqual([]);
    expect((await put(other, `${LISTINGS}/${id}`, { name: "Mine" })).status).toBe(404);
    expect((await upload(other, `${LISTINGS}/${id}`)).status).toBe(404);
    expect((await post(other, `${LISTINGS}/${id}/send`)).status).toBe(404);
    expect((await request(app).delete(`${LISTINGS}/${id}`).set(as(other))).status).toBe(404);
  });

  it("ignores fields that aren't the host's to decide", async () => {
    const id = await start();
    await put(host, `${LISTINGS}/${id}`, { name: "Orchard", state: "approved", ownerId: "0".repeat(24) });
    const listing = (await ListingModel.findById(id))!;
    expect(listing.state).toBe("draft");
    expect(listing.ownerId.toString()).not.toBe("0".repeat(24));
  });

  it("stores photos in the database and shows them", async () => {
    const id = await start();
    const { url } = (await upload(host, `${LISTINGS}/${id}`)).body.data;
    const photo = await request(app).get(url);
    expect(photo.status).toBe(200);
    expect(photo.headers["content-type"]).toBe("image/jpeg");
    expect(photo.headers["cache-control"]).toContain("immutable");
    expect(Buffer.compare(photo.body, JPEG)).toBe(0);
    expect((await request(app).get("/villa-photos/unknown.jpg")).status).toBe(404);
  });

  it("refuses files that aren't photos, and photos of someone else", async () => {
    const id = await start();
    expect((await upload(host, `${LISTINGS}/${id}`, Buffer.from("<script>alert(1)</script>"))).status).toBe(400);
    expect((await upload(host, `${LISTINGS}/${id}`, Buffer.concat([JPEG, Buffer.alloc(2 * 1024 * 1024)]))).status).toBe(400);
    const { url } = (await upload(admin, `${LISTINGS}/${await start(admin)}`)).body.data;
    for (const photo of [url, "https://example.com/a.jpg", "javascript:alert(1)"])
      expect((await put(host, `${LISTINGS}/${id}`, { photos: [photo] })).status).toBe(400);
  });

  it("removes the photos with the listing", async () => {
    const { id } = await filled();
    expect((await request(app).delete(`${LISTINGS}/${id}`).set(as(host))).status).toBe(200);
    expect(await VillaPhotoModel.countDocuments()).toBe(0);
  });
});

describe("Sending it to the team", () => {
  it("needs everything filled in", async () => {
    const missing = { name: "", photos: [], amenities: [], prices: {}, hostPhone: "12", advancePercent: undefined, exactAddress: "" };
    const { id, photos } = await filled();
    for (const [field, value] of Object.entries(missing)) {
      await put(host, `${LISTINGS}/${id}`, { ...DETAILS, photos, [field]: value });
      expect([field, (await post(host, `${LISTINGS}/${id}/send`)).status]).toEqual([field, 400]);
    }
    await put(host, `${LISTINGS}/${id}`, { ...DETAILS, photos, place: "other", area: "" });
    expect((await post(host, `${LISTINGS}/${id}/send`)).status).toBe(400);
  });

  it("stays closed while the team looks, until the host takes it back", async () => {
    const { id } = await filled();
    expect((await post(host, `${LISTINGS}/${id}/send`)).status).toBe(200);
    expect(mail.sendTeamListingEmail).toHaveBeenCalledWith("Orchard House", "Sarangkot, Pokhara", { name: "Example Host", phone: "+977 9800000000" });
    expect((await put(host, `${LISTINGS}/${id}`, { name: "Other" })).status).toBe(409);
    expect((await request(app).delete(`${LISTINGS}/${id}`).set(as(host))).status).toBe(409);
    const seen = await sentAt(id);

    expect((await post(host, `${LISTINGS}/${id}/take-back`)).status).toBe(200);
    expect((await put(host, `${LISTINGS}/${id}`, DETAILS)).status).toBe(200);
    expect((await post(admin, `${TEAM}/${id}/approve`, { sentAt: seen })).status).toBe(404);
  });

  it("can't be approved in a version the team didn't see", async () => {
    const { id } = await filled();
    await post(host, `${LISTINGS}/${id}/send`);
    const seen = await sentAt(id);
    await post(host, `${LISTINGS}/${id}/take-back`);
    await new Promise((done) => setTimeout(done, 5));
    await post(host, `${LISTINGS}/${id}/send`);
    expect((await post(admin, `${TEAM}/${id}/approve`, { sentAt: seen })).status).toBe(409);
    expect(await VillaModel.countDocuments()).toBe(0);
  });
});

describe("The team", () => {
  it("is the only one who sees and decides", async () => {
    const { id } = await filled();
    await post(host, `${LISTINGS}/${id}/send`);
    expect((await get(host, TEAM)).status).toBe(403);
    expect((await post(host, `${TEAM}/${id}/approve`, { sentAt: await sentAt(id) })).status).toBe(403);
    const [listing] = (await get(admin, TEAM)).body.data;
    expect(listing).toMatchObject({ name: "Orchard House", where: "Sarangkot, Pokhara", account: { email: "host@example.com" } });
    expect(listing.houseRules).toEqual(["Children are welcome", "No pets", "No smoking inside", "No parties or loud music", "Shoes off inside"]);
  });

  it("asks for changes with a note", async () => {
    const { id } = await filled();
    await post(host, `${LISTINGS}/${id}/send`);
    expect((await post(admin, `${TEAM}/${id}/changes`, { sentAt: await sentAt(id), note: " " })).status).toBe(400);
    expect((await post(admin, `${TEAM}/${id}/changes`, { sentAt: await sentAt(id), note: "Add a photo of the bathroom" })).status).toBe(200);
    expect((await get(host, LISTINGS)).body.data[0]).toMatchObject({ state: "changes", note: "Add a photo of the bathroom" });
    expect((await post(host, `${LISTINGS}/${id}/send`)).status).toBe(200);
  });

  it("puts the villa on the site, for its host to manage", async () => {
    const { villaId, photos } = await approved();
    const { data } = (await request(app).get("/api/v1/villas/slug/orchard-house")).body;
    expect(data).toMatchObject({
      _id: villaId, location: "Pokhara, Nepal", area: "Sarangkot, Pokhara", address: "Sarangkot, Pokhara, Nepal", img: photos[0],
      price: 10000, terms: { advancePercent: 50, refundDays: 14 },
      pricing: { guestsIncluded: 2, days: [0, 1, 2, 3, 4], otherDaysPrice: 14000, extraGuestPrice: 500 },
    });
    expect(JSON.stringify(data)).not.toMatch(/9800000000|Ward 18|ownerId/);
    expect(mail.sendListingApprovedEmail).toHaveBeenCalledWith("host@example.com", "Example Host", "Orchard House");

    const { villas } = (await get(host, "/api/v1/host")).body.data;
    expect(villas).toHaveLength(1);
    expect((await get(host, LISTINGS)).body.data).toEqual([]);
    expect((await request(app).get(photos[0])).status).toBe(200);
  });

  it("can approve only once", async () => {
    const { id } = await filled();
    await post(host, `${LISTINGS}/${id}/send`);
    const answers = await Promise.all([approve(id), approve(id)]);
    expect(answers.filter((a) => a.status === 200)).toHaveLength(1);
    expect(await VillaModel.countDocuments()).toBe(1);
  });

  it("gives a second villa with the same name an address of its own", async () => {
    await approved();
    await approved();
    expect((await VillaModel.find().sort({ slug: 1 })).map((v) => v.slug)).toEqual(["orchard-house", "orchard-house-2"]);
  });
});

describe("Editing a villa on the site", () => {
  const edit = async (villaId: string, changes = {}, token = host) => {
    const { _id, slug, visible, name, place, area, price, pricing, ...now } = (await get(token, `/api/v1/host/villas/${villaId}`)).body.data;
    return put(token, `/api/v1/host/villas/${villaId}`, { ...now, ...changes });
  };

  it("changes what guests see, but not the name or place", async () => {
    const { villaId, photos } = await approved();
    const { url } = (await upload(host, `/api/v1/host/villas/${villaId}`)).body.data;
    const res = await edit(villaId, {
      photos: [url, photos[1]], guests: 1, name: "Another Name", isActive: false, price: 1,
      rules: { children: true, pets: true, smoking: false, parties: false }, terms: { advancePercent: 20, refundDays: 7 },
    });
    expect(res.status).toBe(200);
    const villa = (await VillaModel.findById(villaId))!;
    expect(villa).toMatchObject({ name: "Orchard House", isActive: true, price: 10000, img: url, guests: 1 });
    expect(villa.pricing!.guestsIncluded).toBe(1);
    expect(villa.houseRules).toContain("Pets can stay");
    expect(villa.houseRules).not.toContain("No pets");
    expect(villa.terms).toMatchObject({ advancePercent: 20, refundDays: 7 });
  });

  it("keeps the texts of a villa that didn't come from the form", async () => {
    const { villaId } = await approved();
    await VillaModel.updateOne({ _id: villaId }, {
      $set: { houseRules: ["The pool closes at 9 PM"], photos: [{ url: "/photos/pipal-dusk.jpg", caption: "At dusk" }], terms: { advanceAmount: 10000, refundDays: 8 } },
      $unset: { stayRules: "" },
    });
    expect((await edit(villaId, { baths: 3 })).status).toBe(200);
    const villa = (await VillaModel.findById(villaId))!;
    expect(villa.houseRules).toEqual(["The pool closes at 9 PM"]);
    expect(villa.photos[0]).toMatchObject({ url: "/photos/pipal-dusk.jpg", caption: "At dusk" });
    expect(villa.terms).toMatchObject({ advanceAmount: 10000, refundDays: 8 });
    expect(villa.terms!.advancePercent).toBeUndefined();
  });

  it("is for the host of that villa only", async () => {
    const { villaId } = await approved();
    const other = await registerAndLogin("other@example.com");
    await approved(other);
    expect((await get(other, `/api/v1/host/villas/${villaId}`)).status).toBe(404);
    expect((await put(other, `/api/v1/host/villas/${villaId}`, { ...DETAILS, terms: {}, photos: ["x"] })).status).toBe(404);
    expect((await upload(other, `/api/v1/host/villas/${villaId}`)).status).toBe(404);
  });
});

describe("Bookings of such a villa", () => {
  const ask = async (villaId: string, guest: string, from: number) =>
    (await post(guest, `${BOOKING_API}/requests`, {
      villaId, checkIn: daysFromNow(from), checkOut: daysFromNow(from + 2), guests: 2,
      guestName: "Test Guest", phone: "+977 9811111111", arrival: "afternoon",
    })).body.data._id as string;

  it("give the exact address to a guest who paid, and not before", async () => {
    const { villaId } = await approved();
    const guest = await registerAndLogin("guest@example.com");
    const id = await ask(villaId, guest, 40);
    await request(app).patch(`/api/v1/host/bookings/${id}/accept`).set(as(host)).send({});
    const see = async () => (await get(guest, `${BOOKING_API}/${id}`)).body.data;
    expect(JSON.stringify(await see())).not.toContain("Ward 18");
    await BookingModel.updateOne({ _id: id }, { status: "paid", payments: [{ pidx: "p", amount: 5000, paidAt: new Date() }] });
    expect((await see()).host.address).toBe("Ward 18, above the temple");
  });

  it("show as earnings, minus the fee", async () => {
    const { villaId } = await approved();
    const guest = await registerAndLogin("guest@example.com");
    const make = async (from: number, changes: object) => {
      const id = await ask(villaId, guest, from);
      await BookingModel.updateOne({ _id: id }, { $set: { totalPrice: 20000, ...changes } });
    };
    const paid = (amount: number) => [{ pidx: "p", amount, paidAt: new Date() }];
    await make(40, { status: "paid", payments: paid(10000) });
    await make(50, { status: "cancelled", payments: paid(10000), refund: { amount: 10000, dueAt: new Date() } });
    await make(60, { status: "cancelled", payments: paid(10000) });
    await make(70, {});

    const { data } = (await get(host, "/api/v1/host/earnings")).body;
    expect(data.feePercent).toBe(10);
    expect(data.earnings).toHaveLength(2);
    expect(data.earnings[0]).toMatchObject({ total: 20000, paid: 10000, fee: 2000, net: 18000, cancelled: false });
    expect(data.earnings[1]).toMatchObject({ total: 10000, paid: 10000, fee: 1000, net: 9000, cancelled: true });
    expect(JSON.stringify(data)).not.toMatch(/9811111111|guest@example/);
    expect((await get(guest, "/api/v1/host/earnings")).status).toBe(403);
  });
});

it("clears away what belongs to a deleted account or villa, but not photos on a booking", async () => {
  await filled();
  const { villaId, photos } = await approved();
  const guest = await registerAndLogin("guest@example.com");
  const { _id: userId } = (await UserModel.findOne({ email: "guest@example.com" }))!;
  await BookingModel.create({
    userId, villaId, villaName: "Orchard House", villaType: "Villa", location: "Pokhara, Nepal", image: photos[0],
    checkIn: new Date(), checkOut: new Date(), guests: 2, pricePerNight: 1, totalPrice: 1, nights: 1,
  });
  expect(guest).toBeTruthy();
  const owner = (await UserModel.findOne({ email: "host@example.com" }))!;
  expect((await request(app).delete(`/api/v1/admin/users/${owner._id}`).set(as(admin))).status).toBe(200);
  expect(await ListingModel.countDocuments({ state: "draft" })).toBe(0);
  expect(await VillaPhotoModel.countDocuments()).toBe(5);
  expect((await request(app).delete(`/api/v1/admin/villas/${villaId}`).set(as(admin))).status).toBe(200);
  expect((await VillaPhotoModel.find()).map((p) => `/villa-photos/${p._id}.jpg`)).toEqual([photos[0]]);
});

it("keeps a villa that has no listing out of all this", async () => {
  await createVilla();
  expect((await get(admin, TEAM)).body.data).toEqual([]);
});
