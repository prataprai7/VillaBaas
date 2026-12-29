import { Router } from "express";
import { adminListingController } from "../../controllers/listing.controller";
import { adminMiddleware, authorizedMiddleware } from "../../middlewares/auth.middleware";

const router = Router();

router.use(authorizedMiddleware, adminMiddleware);

router.get("/",             adminListingController.list);
router.post("/:id/approve", adminListingController.approve);
router.post("/:id/changes", adminListingController.askForChanges);

export default router;
