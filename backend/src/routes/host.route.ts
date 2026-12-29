import { Router } from "express";
import { hostController } from "../controllers/host.controller";
import { authorizedMiddleware, hostMiddleware } from "../middlewares/auth.middleware";

const router = Router();

router.use(authorizedMiddleware, hostMiddleware);

router.get("/",                      hostController.overview);
router.patch("/bookings/:id/accept",  hostController.accept);
router.patch("/bookings/:id/decline", hostController.decline);
router.put("/villas/:id/nights",      hostController.setNights);
router.put("/villas/:id/prices",      hostController.setPrices);

export default router;
