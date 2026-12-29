import { Router } from "express";
import { listingController } from "../controllers/listing.controller";
import { authorizedMiddleware } from "../middlewares/auth.middleware";
import { photoUpload } from "../middlewares/photo-upload.middleware";

const router = Router();

router.use(authorizedMiddleware);

router.get("/",               listingController.list);
router.post("/",              listingController.create);
router.put("/:id",            listingController.save);
router.delete("/:id",         listingController.remove);
router.post("/:id/photos",    photoUpload, listingController.addPhoto);
router.post("/:id/send",      listingController.send);
router.post("/:id/take-back", listingController.takeBack);

export default router;
