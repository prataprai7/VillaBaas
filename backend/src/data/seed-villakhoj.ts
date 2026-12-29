import { VillaModel } from "../models/villa.model";
import { SeedVilla } from "./villakhoj-villas";

/** What hosts change themselves, under Calendar and prices and under Your villa. */
const HOSTS_OWN = [
    "price", "pricing", "terms", "guests", "rooms", "baths", "img", "photos",
    "amenities", "description", "houseRules", "checkIn", "checkOut",
] as const;

interface SeedOptions {
    update: boolean;
    hideOlder: boolean;
}

export async function seedVillaKhoj(villas: SeedVilla[], options: SeedOptions) {
    const result = { added: [] as string[], updated: [] as string[], kept: [] as string[], hidden: [] as string[] };
    await VillaModel.init(); // the unique slug index must exist first

    // Lists show the newest villa first, so the first of ours is added last.
    for (const villa of [...villas].reverse()) {
        const seeded = await VillaModel.findOne({ slug: villa.slug });
        // A villa with the same name from before villas had a slug.
        const older = seeded ? null : await VillaModel.findOne({ name: villa.name, slug: { $exists: false } });
        const existing = seeded ?? older;

        if (!existing) {
            await VillaModel.create(villa);
            result.added.push(villa.name);
        } else if (older || options.update) {
            // Old bookings find their villa by name and location, so keep the location.
            const { location, ...rest } = villa;
            const hosted = await VillaModel.exists({ _id: existing._id, ownerId: { $exists: true } });
            const fields: Partial<SeedVilla> = { ...rest };
            if (hosted) HOSTS_OWN.forEach((field) => delete fields[field]);
            await VillaModel.updateOne({ _id: existing._id }, { $set: fields });
            result.updated.push(villa.name);
        } else {
            result.kept.push(villa.name);
            // Villas added before bookings needed these.
            if (villa.terms) await VillaModel.updateOne({ _id: existing._id, terms: { $exists: false } }, { $set: { terms: villa.terms } });
        }
    }

    if (options.hideOlder) {
        const others = await VillaModel.find({
            slug: { $nin: villas.map((villa) => villa.slug) },
            isActive: { $ne: false },
        });
        await VillaModel.updateMany({ _id: { $in: others.map((villa) => villa._id) } }, { isActive: false });
        result.hidden = others.map((villa) => villa.name);
    }
    return result;
}
