import { HostAcceptDTO, HostNightsDTO, HostPricesDTO } from "../dtos/host.dto";
import { HttpException } from "../exceptions/http-exception";
import { DeclineReason, IBooking } from "../models/booking.model";
import { IVilla } from "../models/villa.model";
import { BookedNightMongoRepository } from "../repositories/booked-night.repository";
import { BookingMongoRepository } from "../repositories/booking.repository";
import { VillaMongoRepository } from "../repositories/villa.repository";
import { isoDay, parseIsoDay, toNepalDay } from "../utils/date.util";
import { earningOf } from "../utils/earning.util";
import { FEE_PERCENT } from "../utils/fee.util";
import { HostBooking, viewForHost } from "../utils/host-view.util";
import { usualNightPrice, usualPricing } from "../utils/pricing.util";
import { stageOf } from "../utils/booking-view.util";
import { StayRequestService } from "./stay-request.service";

const DAY_MS = 24 * 60 * 60 * 1000;
const PAST_DAYS = 60;    // how long a finished stay stays in the list
const AHEAD_DAYS = 420;  // a little more than the 12 months of the calendar

const bookingRepository = new BookingMongoRepository();
const nightRepository = new BookedNightMongoRepository();
const villaRepository = new VillaMongoRepository();
const stayRequestService = new StayRequestService();

const isMongoId = (id: string) => /^[a-f\d]{24}$/i.test(id);

/** What hosts do themselves. Every step first checks that the villa is theirs. */
export class HostService {
    /** Everything the host pages show. A host has a few villas, so it fits in one answer. */
    async overview(ownerId: string) {
        const villas = await villaRepository.findByOwner(ownerId);
        const today = toNepalDay(new Date());
        const [bookings, nights] = await Promise.all([
            villas.length ? bookingRepository.findForVillas(villas, new Date(today.getTime() - PAST_DAYS * DAY_MS)) : [],
            Promise.all(villas.map((villa) => nightRepository.findTaken(today, new Date(today.getTime() + AHEAD_DAYS * DAY_MS), villa._id))),
        ]);
        return {
            feePercent: FEE_PERCENT,
            villas: villas.map((villa, i) => ({
                _id: villa._id.toString(),
                slug: villa.slug,
                name: villa.name,
                area: villa.area || villa.location,
                img: villa.photos?.[0]?.url || villa.img,
                visible: villa.isActive !== false,
                guests: villa.guests,
                price: villa.price,
                pricing: villa.pricing,
                nightPrices: villa.nightPrices ?? [],
                checkIn: villa.checkIn,
                blocked: nights[i].filter((n) => n.blocked).map((n) => ({ night: isoDay(n.night), reason: n.blocked! })),
                held: nights[i].filter((n) => !n.blocked).map((n) => isoDay(n.night)),
            })),
            bookings: bookings.filter(concernsHost).map((booking) => viewForHost(booking, villaOf(booking, villas))),
        };
    }

    /** Every booking that brought or will bring money, however long ago. */
    async earnings(ownerId: string) {
        const villas = await villaRepository.findByOwner(ownerId);
        const bookings = villas.length ? await bookingRepository.findForVillas(villas, new Date(0)) : [];
        return {
            feePercent: FEE_PERCENT,
            villas: villas.map(({ _id, name }) => ({ _id: _id.toString(), name })),
            earnings: bookings.flatMap((booking) => earningOf(booking, villaOf(booking, villas)) ?? []),
        };
    }

    async accept(ownerId: string, bookingId: string, answer: HostAcceptDTO): Promise<void> {
        const { villa } = await this.findBooking(ownerId, bookingId);
        if (!villa.host) throw new HttpException(400, "We don't have your phone number yet. Please contact us");
        await stayRequestService.accept(bookingId, { ...answer, hostName: villa.host.name, hostPhone: villa.host.phone });
    }

    async decline(ownerId: string, bookingId: string, reason: DeclineReason): Promise<void> {
        await this.findBooking(ownerId, bookingId);
        await stayRequestService.decline(bookingId, reason);
    }

    /** Blocks nights, or opens them and gives them a price of their own. */
    async setNights(ownerId: string, villaId: string, data: HostNightsDTO): Promise<void> {
        const villa = await this.findVilla(ownerId, villaId);
        const today = isoDay(toNepalDay(new Date()));
        if (data.nights[0] < today) throw new HttpException(400, "Those nights have already passed");
        const nights = data.nights.map((night) => parseIsoDay(night)!);

        if (!data.open) {
            const blocked = await nightRepository.block(villa._id, nights, data.reason);
            if (!blocked) throw new HttpException(409, "A guest has one of those nights. Please choose others");
            return;
        }
        await nightRepository.unblock(villa._id, nights);
        if (data.price === undefined) return;
        const { price } = data;
        const isUsual = price === "usual" || nights.every((night) => usualNightPrice(villa, night) === price);
        await villaRepository.setNightPrices(villaId, data.nights, isUsual ? undefined : (price as number), today);
    }

    async setPrices(ownerId: string, villaId: string, data: HostPricesDTO): Promise<void> {
        const villa = await this.findVilla(ownerId, villaId);
        if (data.guestsIncluded > villa.guests) throw new HttpException(400, `Your villa takes at most ${villa.guests} guests`);
        const { price, pricing } = usualPricing(data, villa.guests, villa.pricing?.guestsFrom);
        await villaRepository.setUsualPrices(villaId, price, pricing);
    }

    // Someone else's villa or booking looks the same as one that doesn't exist.

    private async findVilla(ownerId: string, villaId: string): Promise<IVilla> {
        const villa = isMongoId(villaId) ? await villaRepository.findOwned(villaId, ownerId) : null;
        if (!villa) throw new HttpException(404, "Villa not found");
        return villa;
    }

    private async findBooking(ownerId: string, bookingId: string): Promise<{ booking: IBooking; villa: IVilla }> {
        const booking = isMongoId(bookingId) ? await bookingRepository.findById(bookingId) : null;
        const villa = booking?.villaId && (await villaRepository.findOwned(booking.villaId.toString(), ownerId));
        if (!booking || !villa) throw new HttpException(404, "Booking not found");
        return { booking, villa };
    }
}

/** Leaves out bookings from the app that a guest started and never paid for. */
const concernsHost = (booking: IBooking) =>
    Boolean(booking.request) ||
    booking.paymentMethod === "cash" ||
    ["booked", "completed"].includes(stageOf(booking)) ||
    booking.payments?.length > 0;

/** Older bookings know their villa only by name. */
const villaOf = (booking: IBooking, villas: IVilla[]): HostBooking["villaId"] =>
    (booking.villaId ?? villas.find((v) => v.name === booking.villaName && v.location === booking.location)!._id).toString();
