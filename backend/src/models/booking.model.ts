import mongoose, { Schema, Document } from "mongoose";

export const ARRIVALS = ["afternoon", "evening", "late", "unknown"] as const;
export type Arrival = (typeof ARRIVALS)[number];

export const DECLINE_REASONS = ["dates", "guests", "repairs", "other"] as const;
export type DeclineReason = (typeof DECLINE_REASONS)[number];

// What the guest sent the host, and the answer. Bookings made without asking
// the host first (the mobile app, and everything from before) don't have one.
export interface StayRequest {
    guestName: string;
    phone: string;
    arrival: Arrival;
    message?: string;
    sentAt: Date;
    answerBy: Date;
    answer?: "accepted" | "declined";
    answeredAt?: Date;
    declineReason?: DeclineReason; // the guest sees it
    payBy?: Date;          // last moment to start the first payment
    closedNoticeAt?: Date; // when we told the guest nobody answered
}

export interface BookingTerms {
    advance?: number;      // NPR that books the villa. Missing until the host tells us
    refundUntil?: Date;    // last day to cancel for a full refund, and to pay the rest
}

export interface KhaltiAttempt {
    pidx: string;
    amount: number;        // NPR
    startedAt: Date;
    state: "open" | "pending" | "paid" | "failed";
}

export interface BookingPayment {
    pidx: string;
    amount: number;        // NPR
    paidAt: Date;
}

export interface BookingRefund {
    amount: number;        // NPR
    dueAt: Date;
    sentAt?: Date;
}

export interface VillaHost {
    name: string;
    phone: string;
    address?: string; // of the villa, on a booking
}

export interface IBooking extends Document {
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    villaId?: mongoose.Types.ObjectId; // missing on older bookings
    villaName: string;
    villaType: string;
    location: string;
    image: string;
    checkIn: Date;
    checkOut: Date;
    guests: number;
    pricePerNight: number;
    totalPrice: number;
    nights: number;
    status: "paid" | "unpaid" | "cancelled" | "completed";
    paymentMethod?: string;
    khaltiPidxs: string[];        // every Khalti payment started for this booking
    khaltiPaidPidx?: string;      // the one that paid for it
    khaltiRefundsDue: string[];   // money received that the booking could not use
    code?: string;                // e.g. VK-7F3KQ2
    request?: StayRequest;
    terms?: BookingTerms;
    host?: VillaHost;             // only shown to the guest once the villa is booked
    holdUntil?: Date;             // the dates are kept for the guest until then
    khaltiAttempts: KhaltiAttempt[];
    payments: BookingPayment[];
    refund?: BookingRefund;
    restReminderAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const part = (fields: Record<string, unknown>) => new Schema(fields as any, { _id: false });

const BookingSchema: Schema = new Schema<IBooking>(
    {
        userId:        { type: Schema.Types.ObjectId, ref: "User", required: true },
        villaId:       { type: Schema.Types.ObjectId, ref: "Villa", required: false },
        villaName:     { type: String, required: true },
        villaType:     { type: String, required: true },
        location:      { type: String, required: true },
        image:         { type: String, required: true },
        checkIn:       { type: Date,   required: true },
        checkOut:      { type: Date,   required: true },
        guests:        { type: Number, required: true },
        pricePerNight: { type: Number, required: true },
        totalPrice:    { type: Number, required: true },
        nights:        { type: Number, required: true },
        status: {
            type:    String,
            enum:    ["paid", "unpaid", "cancelled", "completed"],
            default: "unpaid",
        },
        paymentMethod: { type: String, required: false },
        khaltiPidxs:      { type: [String], default: [] },
        khaltiPaidPidx:   { type: String, required: false },
        khaltiRefundsDue: { type: [String], default: [] },
        code:             { type: String },
        request: {
            type: part({
                guestName:      { type: String, required: true },
                phone:          { type: String, required: true },
                arrival:        { type: String, enum: ARRIVALS, required: true },
                message:        { type: String },
                sentAt:         { type: Date, required: true },
                answerBy:       { type: Date, required: true },
                answer:         { type: String, enum: ["accepted", "declined"] },
                answeredAt:     { type: Date },
                declineReason:  { type: String, enum: DECLINE_REASONS },
                payBy:          { type: Date },
                closedNoticeAt: { type: Date },
            }),
            default: undefined,
        },
        terms:  { type: part({ advance: Number, refundUntil: Date }), default: undefined },
        host:   { type: part({ name: String, phone: String, address: String }), default: undefined },
        refund: { type: part({ amount: Number, dueAt: Date, sentAt: Date }), default: undefined },
        holdUntil:      { type: Date },
        restReminderAt: { type: Date },
        khaltiAttempts: {
            type: [part({
                pidx:      { type: String, required: true },
                amount:    { type: Number, required: true },
                startedAt: { type: Date, required: true },
                state:     { type: String, enum: ["open", "pending", "paid", "failed"], default: "open" },
            })],
            default: [],
        },
        payments: {
            type: [part({
                pidx:   { type: String, required: true },
                amount: { type: Number, required: true },
                paidAt: { type: Date, required: true },
            })],
            default: [],
        },
    },
    { timestamps: true }
);

BookingSchema.index({ villaId: 1, checkOut: 1 });
BookingSchema.index({ code: 1 }, { unique: true, sparse: true });

export const BookingModel = mongoose.model<IBooking>("Booking", BookingSchema);
