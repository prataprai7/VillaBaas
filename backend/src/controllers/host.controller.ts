import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";
import { HostAcceptDTO, HostDeclineDTO, HostNightsDTO, HostPricesDTO } from "../dtos/host.dto";
import { VillaDetailsDTO } from "../dtos/villa-details.dto";
import { HttpException } from "../exceptions/http-exception";
import { IUser } from "../models/user.model";
import { HostService } from "../services/host.service";
import { HostVillaService } from "../services/host-villa.service";
import { ApiResponseHelper } from "../utils/apihelper.util";

const hostService = new HostService();
const hostVillaService = new HostVillaService();

export const read = <T>(schema: ZodType<T>, body: unknown): T => {
    const parsed = schema.safeParse(body ?? {});
    if (!parsed.success) throw new HttpException(400, parsed.error.issues[0].message);
    return parsed.data;
};

/** Runs one step for the host who is logged in. Problems go to the error handler in app.ts. */
export const forHost =
    (message: string, work: (ownerId: string, req: Request) => Promise<unknown>) =>
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            const data = await work((req.user as IUser)._id.toString(), req);
            return ApiResponseHelper.success(res, data ?? null, message);
        } catch (error) {
            return next(error);
        }
    };

export const hostController = {
    overview: forHost("Host page fetched", (owner) => hostService.overview(owner)),
    earnings: forHost("Earnings fetched", (owner) => hostService.earnings(owner)),
    accept: forHost("Request accepted", (owner, { params, body }) => hostService.accept(owner, params.id, read(HostAcceptDTO, body))),
    decline: forHost("Request declined", (owner, { params, body }) => hostService.decline(owner, params.id, read(HostDeclineDTO, body).reason)),
    setNights: forHost("Nights saved", (owner, { params, body }) => hostService.setNights(owner, params.id, read(HostNightsDTO, body))),
    setPrices: forHost("Prices saved", (owner, { params, body }) => hostService.setPrices(owner, params.id, read(HostPricesDTO, body))),
    getVilla: forHost("Villa fetched", (owner, { params }) => hostVillaService.get(owner, params.id)),
    updateVilla: forHost("Villa saved", (owner, { params, body }) => hostVillaService.update(owner, params.id, read(VillaDetailsDTO, body))),
    addPhoto: forHost("Photo saved", (owner, { params, file }) => hostVillaService.addPhoto(owner, params.id, file?.buffer)),
};
