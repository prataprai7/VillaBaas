import { VillaDetailsDTO } from "../dtos/villa-details.dto";
import { HttpException } from "../exceptions/http-exception";
import { IVilla, VillaPhoto } from "../models/villa.model";
import { VillaMongoRepository } from "../repositories/villa.repository";
import { ownRuleLines, ruleLines } from "../utils/house-rules.util";
import { VillaPhotoService } from "./villa-photo.service";

const villaRepository = new VillaMongoRepository();
const photoService = new VillaPhotoService();

/** Older villas have a main image and more images instead of a list of photos. */
const photosOf = (villa: IVilla): VillaPhoto[] =>
    villa.photos?.length
        ? villa.photos.map(({ url, caption }) => ({ url, caption }))
        : [villa.img, ...(villa.additionalImages ?? [])].filter(Boolean).map((url) => ({ url, caption: "" }));

/** What hosts change on the page of their own villa. */
export class HostVillaService {
    async get(ownerId: string, villaId: string) {
        const villa = await this.find(ownerId, villaId);
        return {
            _id: villa._id.toString(),
            slug: villa.slug,
            visible: villa.isActive !== false,
            name: villa.name,
            place: villa.place,
            area: villa.area || villa.location,
            exactAddress: villa.exactAddress ?? "",
            description: villa.description,
            photos: photosOf(villa).map((photo) => photo.url),
            guests: villa.guests,
            rooms: villa.rooms,
            beds: villa.beds,
            baths: villa.baths,
            amenities: villa.amenities,
            rules: villa.stayRules,
            otherRules: ownRuleLines(villa.stayRules, villa.houseRules),
            checkIn: villa.checkIn,
            checkOut: villa.checkOut,
            terms: villa.terms ?? {},
            price: villa.price,
            pricing: villa.pricing,
            hostName: villa.host?.name ?? "",
            hostPhone: villa.host?.phone ?? "",
        };
    }

    async update(ownerId: string, villaId: string, data: VillaDetailsDTO): Promise<void> {
        const villa = await this.find(ownerId, villaId);
        const before = photosOf(villa);
        await photoService.check(villa._id, data.photos, before.map((photo) => photo.url));

        const { hostName, hostPhone, rules, otherRules, photos, terms, ...details } = data;
        const { pricing } = villa;
        await villaRepository.updateDetails(villaId, {
            ...details,
            photos: photos.map((url) => before.find((photo) => photo.url === url) ?? { url, caption: "" }),
            img: photos[0],
            additionalImages: photos.slice(1),
            ...(rules && { stayRules: rules }),
            houseRules: ruleLines(rules ?? villa.stayRules, otherRules),
            terms,
            host: { name: hostName, phone: hostPhone },
            // A price can't be for more people than fit.
            ...(pricing && pricing.guestsIncluded > data.guests && {
                "pricing.guestsIncluded": data.guests,
                "pricing.guestsFrom": Math.min(pricing.guestsFrom ?? 1, data.guests),
            }),
        } as Partial<IVilla>);
        await photoService.tidy(villa._id, photos);
    }

    async addPhoto(ownerId: string, villaId: string, data?: Buffer) {
        return photoService.add((await this.find(ownerId, villaId))._id, data);
    }

    private async find(ownerId: string, villaId: string): Promise<IVilla> {
        const villa = /^[a-f\d]{24}$/i.test(villaId) ? await villaRepository.findOwned(villaId, ownerId) : null;
        if (!villa) throw new HttpException(404, "Villa not found");
        return villa;
    }
}
