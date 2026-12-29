import request from "supertest";
import mongoose from "mongoose";
import app from "../../app";
import { VillaModel } from "../../models/villa.model";
import { BookingModel } from "../../models/booking.model";
import { VILLAKHOJ_VILLAS } from "../../data/villakhoj-villas";
import { seedVillaKhoj } from "../../data/seed-villakhoj";
import { priceStay } from "../../utils/pricing.util";
import { createVilla, daysFromNow, postBooking, registerAndLogin } from "../helpers";

const API = "/api/v1/villas";
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const seedOnly = { update: false, hideOlder: false };

describe("Price of a stay", () => {
    const pipal = VILLAKHOJ_VILLAS.find((v) => v.slug === "pipal-tree-mountain-villa")!;
    const lavanya = VILLAKHOJ_VILLAS.find((v) => v.slug === "lavanya-villa")!;

    it("charges one flat price for villas without a price list", () => {
        expect(priceStay({ price: 5000 }, day("2027-01-08"), day("2027-01-11"), 6)).toEqual({ known: true, total: 15000 });
    });

    it("adds up different night prices and extra guests", () => {
        // Wednesday 22,400, Thursday 24,000, and one extra guest for 2 nights.
        expect(priceStay(pipal, day("2027-01-13"), day("2027-01-15"), 3)).toEqual({ known: true, total: 48300 });
        expect(priceStay(pipal, day("2027-01-13"), day("2027-01-15"), 1)).toEqual({ known: true, total: 46400 });
    });

    it("doesn't guess a price nobody has given", () => {
        expect(priceStay(lavanya, day("2027-01-10"), day("2027-01-12"), 4)).toEqual({ known: true, total: 60000 });
        expect(priceStay(lavanya, day("2027-01-10"), day("2027-01-12"), 5)).toEqual({ known: false, reason: "guests" });
        expect(priceStay(lavanya, day("2027-01-14"), day("2027-01-16"), 4)).toEqual({ known: false, reason: "days" });
        expect(priceStay({ price: 0 }, day("2027-01-10"), day("2027-01-12"), 2)).toEqual({ known: false, reason: "onRequest" });
    });
});

describe("VillaKhoj villas", () => {
    it("adds all 17 villas once, and finds them by their address name", async () => {
        expect((await seedVillaKhoj(VILLAKHOJ_VILLAS, seedOnly)).added).toHaveLength(17);
        expect((await seedVillaKhoj(VILLAKHOJ_VILLAS, seedOnly)).kept).toHaveLength(17);

        const list = await request(app).get(`${API}?limit=100`);
        expect(list.body.data).toHaveLength(17);

        const res = await request(app).get(`${API}/slug/lavanya-villa`);
        expect(res.status).toBe(200);
        expect(res.body.data.pricing).toMatchObject({ guestsIncluded: 4, days: [0, 1, 2, 3, 4] });
        expect((await request(app).get(`${API}/slug/nowhere`)).status).toBe(404);
    });

    it("keeps admin changes unless asked, reuses an older villa and hides the rest", async () => {
        const older = await createVilla({ name: "Villa De Amore", location: "Kathmandu, Nepal" });
        await createVilla({ name: "Archid Villa" });
        await seedVillaKhoj(VILLAKHOJ_VILLAS, seedOnly);

        const reused = await VillaModel.findById(older._id);
        expect(reused).toMatchObject({ slug: "villa-de-amore", price: 12500, location: "Kathmandu, Nepal" });
        expect(await VillaModel.countDocuments({ name: "Villa De Amore" })).toBe(1);

        await VillaModel.updateOne({ slug: "lavanya-villa" }, { price: 31000 });
        expect((await seedVillaKhoj(VILLAKHOJ_VILLAS, { update: false, hideOlder: true })).hidden).toEqual(["Archid Villa"]);
        expect((await VillaModel.findOne({ slug: "lavanya-villa" }))?.price).toBe(31000);
        await seedVillaKhoj(VILLAKHOJ_VILLAS, { update: true, hideOlder: false });
        expect((await VillaModel.findOne({ slug: "lavanya-villa" }))?.price).toBe(30000);

        // Once a villa has a host, its prices are the host's.
        await VillaModel.updateOne({ slug: "lavanya-villa" }, { price: 33000, ownerId: new mongoose.Types.ObjectId() });
        await seedVillaKhoj(VILLAKHOJ_VILLAS, { update: true, hideOlder: false });
        expect((await VillaModel.findOne({ slug: "lavanya-villa" }))?.price).toBe(33000);
    });

    it("doesn't find a hidden villa by its address name", async () => {
        await createVilla({ slug: "hidden-villa", isActive: false });
        expect((await request(app).get(`${API}/slug/hidden-villa`)).status).toBe(404);
    });
});

describe("Taken dates", () => {
    it("lists booked nights without guest details, and leaves the check-out day free", async () => {
        const token = await registerAndLogin("dates@example.com");
        const villa = await createVilla();
        const other = await createVilla({ name: "Other Villa" });
        const res = await postBooking(token, { villaId: villa._id, checkIn: daysFromNow(10), checkOut: daysFromNow(12), guests: 2 });
        expect(res.status).toBe(201);

        const range = `from=${daysFromNow(0)}&to=${daysFromNow(30)}`;
        const nights = await request(app).get(`${API}/${villa._id}/taken-nights?${range}`);
        expect(nights.body.data).toEqual([daysFromNow(10), daysFromNow(11)]);
        expect((await request(app).get(`${API}/${other._id}/taken-nights?${range}`)).body.data).toEqual([]);

        const during = await request(app).get(`${API}/unavailable?from=${daysFromNow(11)}&to=${daysFromNow(13)}`);
        expect(during.body.data).toEqual([villa._id.toString()]);
        const after = await request(app).get(`${API}/unavailable?from=${daysFromNow(12)}&to=${daysFromNow(13)}`);
        expect(after.body.data).toEqual([]);
    });

    it("counts paid bookings from before villas were linked", async () => {
        const villa = await createVilla();
        await BookingModel.collection.insertOne({
            userId: new mongoose.Types.ObjectId(),
            villaName: villa.name,
            location: villa.location,
            checkIn: day(daysFromNow(5)),
            checkOut: day(daysFromNow(7)),
            status: "paid",
        });
        const nights = await request(app).get(`${API}/${villa._id}/taken-nights?from=${daysFromNow(6)}&to=${daysFromNow(30)}`);
        expect(nights.body.data).toEqual([daysFromNow(6)]);
        const taken = await request(app).get(`${API}/unavailable?from=${daysFromNow(6)}&to=${daysFromNow(8)}`);
        expect(taken.body.data).toEqual([villa._id.toString()]);
    });

    it.each(["", "from=2027-01-08", "from=2027-01-08&to=2027-01-08", "from=2027-02-30&to=2027-03-05", "from[$gt]=1&to=2027-01-08"])(
        "refuses dates that make no sense (%s)",
        async (query) => {
            const villa = await createVilla();
            expect((await request(app).get(`${API}/unavailable?${query}`)).status).toBe(400);
            expect((await request(app).get(`${API}/${villa._id}/taken-nights?${query}`)).status).toBe(400);
        }
    );
});

describe("Booking a villa with a price list", () => {
    it("charges the listed total and refuses when the price isn't known", async () => {
        const token = await registerAndLogin("prices@example.com");
        const villa = await createVilla({ price: 10000, pricing: { guestsIncluded: 2, extraGuestPrice: 500 } });
        const strict = await createVilla({ name: "Strict Villa", price: 10000, pricing: { guestsIncluded: 2 } });
        const onRequest = await createVilla({ name: "Request Villa", price: 0 });
        const stay = { checkIn: daysFromNow(20), checkOut: daysFromNow(22), guests: 4 };

        const ok = await postBooking(token, { villaId: villa._id, ...stay });
        expect(ok.body.data).toMatchObject({ totalPrice: 22000, pricePerNight: 11000 });

        for (const refused of [strict, onRequest]) {
            const res = await postBooking(token, { villaId: refused._id, ...stay });
            expect(res.status).toBe(400);
            expect(res.body.message).toMatch(/price/i);
        }
        expect(await BookingModel.countDocuments()).toBe(1);
    });
});
