import { VillaMongoRepository } from "../repositories/villa.repository";
import { CreateVillaDTO, UpdateVillaDTO } from "../dtos/villa.dto";
import { IVilla } from "../models/villa.model";
import { HttpException } from "../exceptions/http-exception";
import { VillaPhotoMongoRepository } from "../repositories/villa-photo.repository";
import { BookedNightMongoRepository } from "../repositories/booked-night.repository";
import { BookingMongoRepository } from "../repositories/booking.repository";
import { isoDay, listNights, toNepalDay } from "../utils/date.util";
import { slugify } from "../utils/slug.util";

const villaRepository = new VillaMongoRepository();
const nightRepository = new BookedNightMongoRepository();
const photoRepository = new VillaPhotoMongoRepository();
const bookingRepository = new BookingMongoRepository();

const DAY_MS = 24 * 60 * 60 * 1000;

export class VillaService {
    async createVilla(data: CreateVillaDTO & { img: string; additionalImages: string[] }): Promise<IVilla> {
        return villaRepository.createVilla({ ...data, slug: await this.freeSlug(data.name) });
    }

    // The villa's name in its web address, with a number when it's taken.
    async freeSlug(name: string): Promise<string | undefined> {
        const base = slugify(name);
        if (!base) return undefined; // e.g. a name in Nepali letters; the id is used instead
        let slug = base;
        for (let n = 2; await villaRepository.slugExists(slug); n++) slug = `${base}-${n}`;
        return slug;
    }

    async updateVilla(id: string, data: UpdateVillaDTO & { img?: string; additionalImages?: string[] }): Promise<IVilla> {
        const existing = await villaRepository.getVillaById(id);
        if (!existing) throw new HttpException(404, "Villa not found");

        const updated = await villaRepository.update(id, data);
        if (!updated) throw new HttpException(500, "Failed to update villa");
        return updated;
    }

    async deleteVilla(id: string): Promise<boolean> {
        const existing = await villaRepository.getVillaById(id);
        if (!existing) throw new HttpException(404, "Villa not found");

        const deleted = await villaRepository.delete(id);
        if (!deleted) throw new HttpException(500, "Failed to delete villa");
        await photoRepository.removeUnused(existing._id, []);
        return deleted;
    }

    async getVillaById(id: string): Promise<IVilla> {
        const villa = await villaRepository.getVillaById(id);
        if (!villa) throw new HttpException(404, "Villa not found");
        return villa;
    }

    // For guests: a villa hidden by an admin looks the same as a missing one.
    async getActiveVillaById(id: string): Promise<IVilla> {
        const villa = await this.getVillaById(id);
        if (villa.isActive === false) throw new HttpException(404, "Villa not found");
        return villa;
    }

    async getActiveVillaBySlug(slug: string): Promise<IVilla> {
        const villa = await villaRepository.getActiveVillaBySlug(slug);
        if (!villa) throw new HttpException(404, "Villa not found");
        return villa;
    }

    // Nights nobody else can book, as YYYY-MM-DD. Holds no guest details.
    async getTakenNights(villaId: string, from: Date, to: Date): Promise<string[]> {
        const villa = await this.getActiveVillaById(villaId);
        const nights = new Set((await nightRepository.findTaken(from, to, villa._id)).map((n) => isoDay(n.night)));

        // Bookings from before nights were reserved one by one.
        const older = await bookingRepository.findPaidWithoutVillaId(
            villa.name,
            villa.location,
            new Date(from.getTime() - DAY_MS),
            new Date(to.getTime() + DAY_MS)
        );
        for (const booking of older) {
            for (const night of listNights(toNepalDay(booking.checkIn), toNepalDay(booking.checkOut))) {
                if (night >= from && night < to) nights.add(isoDay(night));
            }
        }
        return [...nights].sort();
    }

    // Ids of the villas that can't be booked for the whole stay.
    async getUnavailableVillaIds(from: Date, to: Date): Promise<string[]> {
        const taken = await nightRepository.findTaken(from, to);
        const ids = new Set(taken.map((n) => n.villaId.toString()));

        const older = (
            await bookingRepository.findPaidWithoutVillaId(
                undefined,
                undefined,
                new Date(from.getTime() - DAY_MS),
                new Date(to.getTime() + DAY_MS)
            )
        ).filter((b) => toNepalDay(b.checkIn) < to && toNepalDay(b.checkOut) > from);
        for (const booking of older) {
            const villas = await villaRepository.findActiveByNameAndLocation(booking.villaName, booking.location);
            villas.forEach((villa) => ids.add(villa._id.toString()));
        }
        return [...ids];
    }

    async getAllVillasPaginated(page?: string, limit?: string, search?: string, activeOnly = false) {
        const currentPage   = page  && parseInt(page)  > 0 ? parseInt(page)  : 1;
        const currentLimit  = limit && parseInt(limit) > 0 ? parseInt(limit) : 10;
        const currentSearch = search && search.trim() !== "" ? search : undefined;

        const { data, total } = await villaRepository.getAllPaginated(currentPage, currentLimit, currentSearch, activeOnly);
        const totalPages = Math.ceil(total / currentLimit);

        return {
            data,
            pagination: { page: currentPage, limit: currentLimit, total, totalPages },
        };
    }
}