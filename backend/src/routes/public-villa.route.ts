import { Router } from "express";
import { PublicVillaController } from "../controllers/public-villa.controller";

const router = Router();
const publicVillaController = new PublicVillaController();

router.get("/",    publicVillaController.getAllVillas);
router.get("/unavailable", publicVillaController.getUnavailableVillas);
router.get("/slug/:slug",  publicVillaController.getVillaBySlug);
router.get("/:id", publicVillaController.getVillaById);
router.get("/:id/taken-nights", publicVillaController.getTakenNights);

export default router;