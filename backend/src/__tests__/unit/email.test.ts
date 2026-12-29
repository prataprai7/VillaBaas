const send = jest.fn().mockResolvedValue({ data: { id: "1" }, error: null });
jest.mock("resend", () => ({ Resend: jest.fn(() => ({ emails: { send } })) }));

import { BookingModel } from "../../models/booking.model";
import * as mail from "../../services/email.service";

const booking = new BookingModel({
  villaName: "A & B <Villa>", villaType: "Villa", location: "Pokhara", image: "x",
  checkIn: "2027-02-09", checkOut: "2027-02-12", guests: 2, nights: 3, pricePerNight: 100, totalPrice: 68800,
  status: "paid", code: "VK-ABC234",
  terms: { advance: 34400, refundUntil: new Date("2027-01-26") },
  request: { guestName: "Test", phone: "1", arrival: "late", message: "<script>", sentAt: new Date(), answerBy: new Date(), payBy: new Date("2027-01-02T10:00:00Z") },
  payments: [{ pidx: "p", amount: 34400, paidAt: new Date() }],
});

const html = () => send.mock.calls.at(-1)[0].html as string;

it("says what is paid and what is left, and escapes what people typed", async () => {
  await mail.sendBookingConfirmationEmail("guest@example.com", "<b>Test</b>", booking);
  expect(html()).toContain("To pay by Tue, 26 Jan 2027");
  expect(html()).toContain("NPR 34,400");
  expect(html()).toContain("A &amp; B &lt;Villa&gt;");
  expect(html()).not.toContain("<b>Test</b>");
});

it("gives the time to pay in Nepal", async () => {
  await mail.sendRequestAcceptedEmail("guest@example.com", "Test", booking);
  expect(html()).toMatch(/Sat,? 2 Jan, 3:45\sPM Nepal time/);
});

it("only writes to the team when it has an address", async () => {
  send.mockClear();
  await mail.sendTeamRequestEmail(booking);
  expect(send).not.toHaveBeenCalled();
  process.env.BOOKINGS_EMAIL = "team@example.com";
  await mail.sendTeamRequestEmail(booking);
  expect(html()).toContain("&lt;script&gt;");
});

it("throws when Resend refuses", async () => {
  send.mockResolvedValueOnce({ data: null, error: { message: "no" } });
  await expect(mail.sendPaidInFullEmail("guest@example.com", "Test", booking)).rejects.toThrow("no");
});

it("links to the page for a new password on the website", async () => {
  await mail.sendPasswordResetEmail("guest@example.com", "<b>Test</b>", "/reset-password/abc123");
  expect(html()).toContain('href="http://localhost:3000/reset-password/abc123"');
  expect(html()).not.toContain("<b>Test</b>");
});

it("asks the host without giving away the guest's phone number", async () => {
  booking.request!.phone = "+977 9811111111";
  await mail.sendHostRequestEmail("host@example.com", booking);
  expect(html()).toContain("NPR 61,920"); // 68,800 without our 10%
  expect(html()).toContain(`/host/requests/${booking._id}`);
  expect(html()).toContain("&lt;script&gt;");
  expect(html()).not.toContain("9811111111");
  await mail.sendHostBookedEmail("host@example.com", booking);
  expect(html()).toContain("9811111111");
});
