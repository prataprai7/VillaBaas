import { NextFunction, Request, Response } from "express";
import { VillaPhotoMongoRepository } from "../repositories/villa-photo.repository";

const photoRepository = new VillaPhotoMongoRepository();

/** /villa-photos/<id>.jpg. A photo never changes under its address, so browsers may keep it. */
export async function sendVillaPhoto(req: Request, res: Response, next: NextFunction) {
    try {
        const id = req.params.file.replace(/\.\w+$/, "");
        const photo = await photoRepository.find(id);
        if (!photo) return res.status(404).end();
        res.set({
            "Content-Type": photo.type,
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        });
        return res.send(photo.data);
    } catch (error) {
        return next(error);
    }
}
