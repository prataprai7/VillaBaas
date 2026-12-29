import { Request, Response } from "express";
import mongoose from "mongoose";
import { VillaService } from "../services/villa.service";
import { ApiResponseHelper } from "../utils/apihelper.util";
import { nightsBetween, parseIsoDay } from "../utils/date.util";

const villaService = new VillaService();

const MAX_DAYS = 400;

// Reads ?from=2027-01-08&to=2027-01-10, or returns null when it makes no sense.
function readDates(query: Request["query"]): { from: Date; to: Date } | null {
    const from = parseIsoDay(query.from);
    const to = parseIsoDay(query.to);
    if (!from || !to || to <= from || nightsBetween(from, to) > MAX_DAYS) return null;
    return { from, to };
}
const BAD_DATES = "from and to must be dates like 2027-01-08, with to after from";

interface QueryParams {
    page?: string;
    limit?: string;
    search?: string;
}

// Public-facing villa browsing — no auth required. Reuses the same
// VillaService your admin panel already uses; this never touches or
// duplicates that logic, it just exposes read access without the admin gate.
export class PublicVillaController {
    async getAllVillas(req: Request, res: Response) {
        try {
            const { page, limit, search }: QueryParams = req.query;
            const { data, pagination } = await villaService.getAllVillasPaginated(page, limit, search, true);
            return ApiResponseHelper.success(res, data, "Villas fetched successfully", 200, pagination);
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }

    async getVillaById(req: Request, res: Response) {
        try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                return ApiResponseHelper.error(res, "Invalid villa id", 400);
            }

            const villa = await villaService.getActiveVillaById(id);
            return ApiResponseHelper.success(res, villa, "Villa fetched successfully");
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }

    async getVillaBySlug(req: Request, res: Response) {
        try {
            const villa = await villaService.getActiveVillaBySlug(req.params.slug);
            return ApiResponseHelper.success(res, villa, "Villa fetched successfully");
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }

    async getTakenNights(req: Request, res: Response) {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return ApiResponseHelper.error(res, "Invalid villa id", 400);
            }
            const dates = readDates(req.query);
            if (!dates) return ApiResponseHelper.error(res, BAD_DATES, 400);

            const nights = await villaService.getTakenNights(req.params.id, dates.from, dates.to);
            return ApiResponseHelper.success(res, nights, "Taken nights fetched successfully");
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }

    async getUnavailableVillas(req: Request, res: Response) {
        try {
            const dates = readDates(req.query);
            if (!dates) return ApiResponseHelper.error(res, BAD_DATES, 400);

            const ids = await villaService.getUnavailableVillaIds(dates.from, dates.to);
            return ApiResponseHelper.success(res, ids, "Unavailable villas fetched successfully");
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }
}
