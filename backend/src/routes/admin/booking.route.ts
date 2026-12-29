import { Router } from "express";
import { AdminBookingController } from "../../controllers/admin/booking.controller";
import { authorizedMiddleware, adminMiddleware } from "../../middlewares/auth.middleware";

const router = Router();
const adminBookingController = new AdminBookingController();

router.use(authorizedMiddleware, adminMiddleware);

router.get("/",                   adminBookingController.list);
router.get("/:id",                adminBookingController.getById);
router.patch("/:id/accept",       adminBookingController.accept);
router.patch("/:id/decline",      adminBookingController.decline);
router.patch("/:id/refund-sent",  adminBookingController.refundSent);

export default router;
