import mongoose from "mongoose";
import { MAX_PHOTOS } from "../dtos/villa-details.dto";
import { HttpException } from "../exceptions/http-exception";
import { VillaPhotoMongoRepository } from "../repositories/villa-photo.repository";
import { imageTypeOf } from "../utils/image-type.util";

// Some room for photos that were added and taken off again before saving.
const MAX_STORED = MAX_PHOTOS + 10;
const KEEP_LOOSE_MS = 60 * 60 * 1000;

const photoRepository = new VillaPhotoMongoRepository();

/** The photos of one listing or villa. Callers check first that it is the host's own. */
export class VillaPhotoService {
    async add(subject: mongoose.Types.ObjectId, data?: Buffer): Promise<{ url: string }> {
        const type = data && imageTypeOf(data);
        if (!type) throw new HttpException(400, "Only JPEG, PNG and WebP photos are allowed");
        if ((await photoRepository.count(subject)) >= MAX_STORED)
            throw new HttpException(400, "That is too many photos. Save first, then try again in an hour");
        return { url: await photoRepository.add(subject, data, type) };
    }

    /** Refuses addresses that aren't photos of this villa. `known` are those it already shows. */
    async check(subject: mongoose.Types.ObjectId, urls: string[], known: string[] = []): Promise<void> {
        const allowed = new Set([...known, ...(await photoRepository.listUrls(subject))]);
        if (urls.some((url) => !allowed.has(url)) || new Set(urls).size < urls.length)
            throw new HttpException(400, "One of the photos is missing. Please add it again");
    }

    async tidy(subject: mongoose.Types.ObjectId, used: string[]): Promise<void> {
        await photoRepository.removeUnused(subject, used, new Date(Date.now() - KEEP_LOOSE_MS));
    }

    async removeAll(subject: mongoose.Types.ObjectId): Promise<void> {
        await photoRepository.removeUnused(subject, []);
    }

    async move(from: mongoose.Types.ObjectId, to: mongoose.Types.ObjectId): Promise<void> {
        await photoRepository.move(from, to);
    }
}
