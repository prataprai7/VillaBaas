import { Request, Response } from "express";
import { LinkHostDTO } from "../../dtos/host.dto";
import { HostAccountService } from "../../services/host-account.service";
import { ApiResponseHelper } from "../../utils/apihelper.util";

const hostAccountService = new HostAccountService();

const fail = (res: Response, error: any) =>
    ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);

export class VillaHostController {
    async get(req: Request, res: Response) {
        try {
            return ApiResponseHelper.success(res, await hostAccountService.get(req.params.id), "Host fetched successfully");
        } catch (error) {
            return fail(res, error);
        }
    }

    async link(req: Request, res: Response) {
        try {
            const parsed = LinkHostDTO.safeParse(req.body);
            if (!parsed.success) return ApiResponseHelper.error(res, parsed.error.issues[0].message, 400);
            return ApiResponseHelper.success(res, await hostAccountService.link(req.params.id, parsed.data), "Host saved");
        } catch (error) {
            return fail(res, error);
        }
    }

    async unlink(req: Request, res: Response) {
        try {
            await hostAccountService.unlink(req.params.id);
            return ApiResponseHelper.success(res, null, "Host removed");
        } catch (error) {
            return fail(res, error);
        }
    }
}
