import request from "supertest";
import app from "../app";
import { VillaModel } from "../models/villa.model";

export const AUTH_API = "/api/v1/auth";
export const BOOKING_API = "/api/v1/auth/bookings";
export const KHALTI_API = "/api/v1/payments/khalti";

export async function registerAndLogin(email: string) {
  await request(app).post(`${AUTH_API}/register`).send({
    firstName: "Test",
    lastName: "User",
    email,
    password: "password123",
  });
  const res = await request(app)
    .post(`${AUTH_API}/login`)
    .send({ email, password: "password123" });
  return res.body.data.token as string;
}

export function createVilla(overrides = {}) {
  return VillaModel.create({
    name: "Sunset Villa",
    location: "Pokhara",
    address: "Lakeside, Pokhara",
    price: 5000,
    guests: 6,
    rooms: 3,
    baths: 2,
    type: "Villa",
    img: "/uploads/sunset.jpg",
    description: "A beautiful lakeside villa.",
    ...overrides,
  });
}

/** A date that many days from today, as YYYY-MM-DD. */
export function daysFromNow(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function postBooking(token: string, body: object) {
  return request(app).post(BOOKING_API).set("Authorization", `Bearer ${token}`).send(body);
}
