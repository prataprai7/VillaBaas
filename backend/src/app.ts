import express, { Application, Request, Response, NextFunction } from "express";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import { HttpException } from "./exceptions/http-exception";
import { ApiResponseHelper } from "./utils/apihelper.util";
import userRoutes from "./routes/user.route";
import adminUserRoutes from "./routes/admin/user.route";
import adminBookingRoutes from "./routes/admin/booking.route";
import khaltiRoutes from "./routes/khalti.route";
import adminVillaRoutes from "./routes/villa.route";
import publicVillaRoutes from "./routes/public-villa.route";
import assistantRoutes from "./routes/assistant.route";
import bookingRoutes from "./routes/booking.route";
import hostRoutes from "./routes/host.route";
import listingRoutes from "./routes/listing.route";
import adminListingRoutes from "./routes/admin/listing.route";
import { sendVillaPhoto } from "./controllers/villa-photo.controller";
import { PHOTO_PATH } from "./models/villa-photo.model";

const app: Application = express();

app.get("/health", (req: Request, res: Response) => {
  return res.status(200).json({ status: "ok" });
});

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);

      const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  ...(process.env.ALLOWED_ORIGINS?.split(",").map(o => o.trim()) || []),
];

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      const isLocalNetwork =
        /^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin) ||
        /^http:\/\/10\.\d+\.\d+\.\d+(:\d+)?$/.test(origin) ||
        /^http:\/\/172\.(1[6-9]|2\d|3[01])\.\d+\.\d+(:\d+)?$/.test(origin);

      if (isLocalNetwork) return callback(null, true);

      callback(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("combined"));
}


// Villa photos that come with the project (see src/data/villakhoj-villas.ts).
// The build doesn't copy them into dist, so look from the folder the server starts in.
app.use("/photos", express.static(path.join(process.cwd(), "assets/photos"), { maxAge: "7d" }));
app.get(`${PHOTO_PATH}/:file`, sendVillaPhoto);
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.use("/api/v1/auth",            userRoutes);
app.use("/api/v1/auth/bookings",   bookingRoutes);
app.use("/api/v1/admin/users",     adminUserRoutes);
app.use("/api/v1/admin/bookings",  adminBookingRoutes);
app.use("/api/v1/payments/khalti", khaltiRoutes);
app.use("/api/v1/admin/villas",    adminVillaRoutes);
app.use("/api/v1/villas",          publicVillaRoutes);
app.use("/api/v1/admin/listings",  adminListingRoutes);
// Before the other host pages, because these are also for people without a villa yet.
app.use("/api/v1/host/listings",   listingRoutes);
app.use("/api/v1/host",            hostRoutes);
app.use("/api/v1/assistant",       assistantRoutes);

app.use((req: Request, res: Response) => {
  return res.status(404).json({ message: "API not found" });
});

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error("Error:", err);
  if (err instanceof HttpException) {
    return ApiResponseHelper.error(res, err.message, err.status);
  }
  return ApiResponseHelper.error(
    res,
    err?.message || "Internal Server Error",
    500
  );
});

export default app;